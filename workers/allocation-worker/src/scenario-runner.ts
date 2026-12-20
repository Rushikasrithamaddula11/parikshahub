import {
  createLogger,
  runDeterministicAllocation,
  type AllocationCandidateInput,
  type AllocationCentreShiftInput,
} from '@parikshahub/shared';
import {
  processAdmitCardBatch,
  type GeneratedCardArtifact,
  type WorkerAdmitCardJob,
} from './processor';

const logger = createLogger({ service: 'phase3-scenario-runner', level: 'error' });

function buildDataset(candidateCount: number) {
  const districts = ['DIST-01', 'DIST-02', 'DIST-03', 'DIST-04', 'DIST-05'];
  const shifts = [
    { shiftId: 'SH-1', shiftCode: 'D1-S1', label: 'Day 1 Morning', date: '2027-01-10', start: '09:00', end: '11:00' },
    { shiftId: 'SH-2', shiftCode: 'D1-S2', label: 'Day 1 Afternoon', date: '2027-01-10', start: '14:00', end: '16:00' },
    { shiftId: 'SH-3', shiftCode: 'D2-S1', label: 'Day 2 Morning', date: '2027-01-11', start: '09:00', end: '11:00' },
  ];

  const centreShifts: AllocationCentreShiftInput[] = [];
  const seatsPerSlot = Math.max(10, Math.ceil((candidateCount * 1.15) / (districts.length * shifts.length)));
  districts.forEach((districtCode, dIdx) => {
    shifts.forEach((shift) => {
      centreShifts.push({
        centreId: `CTR-${dIdx + 1}`,
        centreCode: `C${String(dIdx + 1).padStart(3, '0')}`,
        centreName: `Government Exam Centre ${dIdx + 1}`,
        centreAddress: `Sector ${dIdx + 1}, District ${districtCode}`,
        districtCode,
        shiftId: shift.shiftId,
        shiftCode: shift.shiftCode,
        examDateIso: shift.date,
        shiftLabel: shift.label,
        startTime: shift.start,
        endTime: shift.end,
        hasGroundFloor: true,
        hasScribeRooms: true,
        totalSeats: seatsPerSlot,
        allocatedSeats: 0,
        accessibleSeats: Math.ceil(seatsPerSlot * 0.25),
        allocatedAccessibleSeats: 0,
        scribeSeats: Math.ceil(seatsPerSlot * 0.15),
        allocatedScribeSeats: 0,
      });
    });
  });

  const baseTime = Date.parse('2026-12-01T09:00:00.000Z');
  const candidates: AllocationCandidateInput[] = Array.from({ length: candidateCount }, (_, i) => {
    const p1 = districts[i % districts.length]!;
    const p2 = districts[(i + 1) % districts.length]!;
    const p3 = districts[(i + 2) % districts.length]!;
    return {
      candidateId: `CAND-${String(i + 1).padStart(5, '0')}`,
      applicationId: `APP-${String(i + 1).padStart(5, '0')}`,
      applicationNo: `PH-2026-${String(i + 1).padStart(5, '0')}`,
      examCycleCode: 'CSE-2026',
      submittedAtIso: new Date(baseTime + i * 1000).toISOString(),
      isEligible: true,
      districtPreferences: [p1, p2, p3],
      requiresGroundFloor: i % 10 === 0,
      requiresScribe: i % 20 === 0,
    };
  });

  return { candidates, centreShifts };
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`SCENARIO ASSERTION FAILED: ${message}`);
  }
}

export async function runAllPhase3Scenarios(candidateCount = 60, pdfCount = 12) {
  const { candidates, centreShifts } = buildDataset(candidateCount);

  // ---------------- Scenario A: Deterministic Large Allocation ----------------
  const run1 = runDeterministicAllocation({ candidates, centreShifts });
  const run2 = runDeterministicAllocation({ candidates, centreShifts });

  assert(
    run1.inputSnapshotHash === run2.inputSnapshotHash,
    'Snapshot hash must be identical across unchanged reruns'
  );
  assert(
    JSON.stringify(run1.decisions) === JSON.stringify(run2.decisions),
    'Decisions must be byte-for-byte identical on identical inputs'
  );

  for (const cap of run1.remainingCapacities) {
    assert(cap.allocatedSeats <= cap.totalSeats, `Centre ${cap.centreCode} exceeded total capacity`);
    assert(
      cap.allocatedAccessibleSeats <= cap.accessibleSeats,
      `Centre ${cap.centreCode} exceeded accessible capacity`
    );
    assert(
      cap.allocatedScribeSeats <= cap.scribeSeats,
      `Centre ${cap.centreCode} exceeded scribe capacity`
    );
  }

  const activeByCandidate = new Set<string>();
  for (const d of run1.decisions) {
    if (d.status === 'ALLOCATED') {
      assert(!activeByCandidate.has(d.candidateId), `Duplicate allocation for ${d.candidateId}`);
      activeByCandidate.add(d.candidateId);
    }
  }
  assert(run1.totalAllocated === candidateCount, 'All eligible candidates should be allocated in Scenario A');

  // ---------------- Scenario B: Interrupted Bulk PDF Generation + Recovery ----------------
  const subset = run1.decisions.filter((d) => d.status === 'ALLOCATED').slice(0, pdfCount);
  const storedArtifacts = new Map<string, GeneratedCardArtifact>();
  const generatedKeys = new Set<string>();
  const makeJobs = (ver = 1): WorkerAdmitCardJob[] =>
    subset.map((d) => ({
      id: `job-${d.candidateId}-v${ver}`,
      batchJobId: 'batch-scenario-b',
      allocationId: d.applicationId,
      candidateId: d.candidateId,
      candidateName: `Candidate ${d.candidateId}`,
      registrationNo: `REG-${d.candidateId}`,
      applicationNo: d.applicationNo,
      examCycleCode: 'CSE-2026',
      examDate: '2027-01-10',
      shiftLabel: d.shiftCode ?? 'D1-S1',
      reportingTime: '08:00 AM',
      examTime: '09:00 – 11:00',
      centreName: `Centre ${d.centreCode}`,
      centreCode: d.centreCode ?? 'C001',
      centreAddress: `Sector 1, ${d.districtCode}`,
      roomCode: d.roomCode ?? 'RM-01',
      seatNumber: d.seatNumber ?? 'RM-01-S01',
      requiresGroundFloor: d.assignedGroundFloor,
      requiresScribe: d.assignedScribeRoom,
      photoVersion: 1,
      cardVersion: ver,
      priority: 'NORMAL',
      status: 'PENDING',
      attempts: 0,
      lastError: null,
    }));

  const halfPoint = Math.floor(pdfCount / 2);
  const jobsRun1 = makeJobs(1);
  const firstPass = await processAdmitCardBatch({
    jobs: jobsRun1,
    batchSize: 4,
    maxRetries: 3,
    logger,
    existingGeneratedKeys: generatedKeys,
    stopAfterProcessed: halfPoint,
    onArtifactStored: async (artifact) => {
      storedArtifacts.set(`${artifact.candidateId}:v${artifact.cardVersion}`, artifact);
    },
  });
  assert(firstPass.interrupted === true, 'First pass should simulate worker kill halfway');
  assert(firstPass.processed === halfPoint, 'First pass should process exactly half the batch');

  // Restart worker with a fresh job list; already-generated keys must be skipped without duplicates
  const jobsRun2 = makeJobs(1);
  const resumePass = await processAdmitCardBatch({
    jobs: jobsRun2,
    batchSize: 4,
    maxRetries: 3,
    logger,
    existingGeneratedKeys: generatedKeys,
    onArtifactStored: async (artifact) => {
      storedArtifacts.set(`${artifact.candidateId}:v${artifact.cardVersion}`, artifact);
    },
  });
  assert(resumePass.skippedDuplicates === halfPoint, 'Resume must skip already-generated cards');
  assert(resumePass.processed === pdfCount - halfPoint, 'Resume must complete remaining cards');
  assert(storedArtifacts.size === pdfCount, 'Every candidate must have exactly 1 generated card');

  // ---------------- Scenario C: Single Photo Update & High-Priority Reissue ----------------
  const targetCandidate = subset[0]!;
  const previousArtifact = storedArtifacts.get(`${targetCandidate.candidateId}:v1`)!;
  const reissueJob: WorkerAdmitCardJob = {
    ...makeJobs(2)[0]!,
    photoVersion: 2,
    priority: 'HIGH_PRIORITY_REISSUE',
  };
  const lowPriorityNoise: WorkerAdmitCardJob = {
    ...makeJobs(1)[1]!,
    status: 'PENDING',
    priority: 'NORMAL',
  };

  const reissueResult = await processAdmitCardBatch({
    jobs: [lowPriorityNoise, reissueJob],
    batchSize: 2,
    maxRetries: 3,
    logger,
    existingGeneratedKeys: generatedKeys,
    onArtifactStored: async (artifact) => {
      storedArtifacts.set(`${artifact.candidateId}:v${artifact.cardVersion}`, artifact);
    },
  });
  assert(
    reissueResult.processedOrder[0] === targetCandidate.candidateId,
    'High-priority reissue MUST execute before normal bulk jobs'
  );
  const newArtifact = storedArtifacts.get(`${targetCandidate.candidateId}:v2`)!;
  assert(newArtifact.photoVersion === 2, 'Reissued card must use updated photoVersion 2');
  assert(newArtifact.qrToken !== previousArtifact.qrToken, 'Reissued card must issue a new QR token');

  return {
    scenarioA: {
      candidates: candidateCount,
      allocated: run1.totalAllocated,
      snapshotHash: run1.inputSnapshotHash.slice(0, 12),
      deterministicMatch: true,
    },
    scenarioB: {
      totalCards: pdfCount,
      firstPassProcessed: firstPass.processed,
      resumeSkippedDuplicates: resumePass.skippedDuplicates,
      resumeGenerated: resumePass.processed,
      finalArtifactCount: storedArtifacts.size,
    },
    scenarioC: {
      reissuedCandidateId: targetCandidate.candidateId,
      prioritizedFirst: reissueResult.processedOrder[0] === targetCandidate.candidateId,
      oldPhotoVersion: previousArtifact.photoVersion,
      newPhotoVersion: newArtifact.photoVersion,
      qrTokenRotated: newArtifact.qrToken !== previousArtifact.qrToken,
    },
  };
}

if (require.main === module) {
  const count = Number.parseInt(process.env.SCENARIO_CANDIDATE_COUNT ?? '60', 10);
  const pdfCount = Number.parseInt(process.env.SCENARIO_PDF_COUNT ?? '12', 10);
  void runAllPhase3Scenarios(count, pdfCount)
    .then((summary) => {
      console.log(JSON.stringify({ status: 'PASSED', summary }, null, 2));
    })
    .catch((err) => {
      console.error('SCENARIO RUNNER FAILED:', err);
      process.exit(1);
    });
}
