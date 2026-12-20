import crypto from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  ConflictError,
  createLogger,
  runDeterministicAllocation,
  type AllocationCentreShiftInput,
  type DomainEvent,
} from '@parikshahub/shared';
import { createApp } from '../src/app';
import type {
  AdmitCardBatchJobRecord,
  AdmitCardJobItemRecord,
  AdmitCardRecord,
  AllocationRunRecord,
  CandidateReqRecord,
  ExamOpsRepository,
  ExamOpsSummary,
  SeatAllocationRecord,
} from '../src/repositories/exam-ops.repository';
import {
  AllocationAdmitCardService,
  type PdfObjectUploader,
} from '../src/services/allocation-admit-card.service';
import {
  processAdmitCardBatch,
  type WorkerAdmitCardJob,
} from '../../../workers/allocation-worker/src/processor';

class FakePdfUploader implements PdfObjectUploader {
  objects = new Map<string, Buffer>();
  async putPdf(params: { bucket: string; objectKey: string; buffer: Buffer }) {
    this.objects.set(`${params.bucket}/${params.objectKey}`, params.buffer);
  }
  async getPresignedDownloadUrl(params: { bucket: string; objectKey: string; expiresInSeconds: number }) {
    return `https://minio.local/${params.bucket}/${params.objectKey}?expires=${params.expiresInSeconds}`;
  }
}

class InMemoryExamOpsTestRepo implements ExamOpsRepository {
  candidates = new Map<string, CandidateReqRecord>();
  slots = new Map<string, AllocationCentreShiftInput>();
  runs = new Map<string, AllocationRunRecord>();
  allocations = new Map<string, SeatAllocationRecord>();
  cards = new Map<string, AdmitCardRecord>();
  batchJobs = new Map<string, AdmitCardBatchJobRecord>();
  jobItems = new Map<string, AdmitCardJobItemRecord>();
  outbox: DomainEvent[] = [];
  inbox = new Set<string>();

  async withTransaction<T>(fn: (repo: ExamOpsRepository) => Promise<T>): Promise<T> {
    return fn(this);
  }
  async listCandidateRequirements(examCycleCode: string) {
    return [...this.candidates.values()].filter((c) => c.examCycleCode === examCycleCode);
  }
  async getCandidateRequirementByCandidate(examCycleCode: string, candidateId: string) {
    return this.candidates.get(`${examCycleCode}:${candidateId}`) ?? null;
  }
  async updateCandidatePhotoVersion(
    examCycleCode: string,
    candidateId: string,
    newPhotoVersion: number,
    newPhotoObjectKey?: string
  ) {
    const existing = this.candidates.get(`${examCycleCode}:${candidateId}`)!;
    const updated = {
      ...existing,
      photoVersion: newPhotoVersion,
      photoObjectKey: newPhotoObjectKey ?? existing.photoObjectKey,
    };
    this.candidates.set(`${examCycleCode}:${candidateId}`, updated);
    return updated;
  }
  async listCentreShifts(filter?: { examCycleCode?: string; districtCode?: string; shiftCode?: string }) {
    return [...this.slots.values()].filter((s) => {
      if (filter?.districtCode && s.districtCode !== filter.districtCode) return false;
      if (filter?.shiftCode && s.shiftCode !== filter.shiftCode) return false;
      return true;
    });
  }
  async updateCentreCapacities(
    updates: Array<{
      centreId: string;
      shiftId: string;
      allocatedSeats: number;
      allocatedAccessibleSeats: number;
      allocatedScribeSeats: number;
    }>
  ) {
    for (const u of updates) {
      const key = `${u.centreId}:${u.shiftId}`;
      const slot = this.slots.get(key);
      if (slot) {
        if (u.allocatedSeats > slot.totalSeats) {
          throw new Error('chk_centre_capacity_bounds violated');
        }
        slot.allocatedSeats = u.allocatedSeats;
        slot.allocatedAccessibleSeats = u.allocatedAccessibleSeats;
        slot.allocatedScribeSeats = u.allocatedScribeSeats;
      }
    }
  }
  async findActiveAllocationRun(examCycleCode: string) {
    return (
      [...this.runs.values()].find(
        (r) => r.examCycleCode === examCycleCode && (r.status === 'QUEUED' || r.status === 'RUNNING')
      ) ?? null
    );
  }
  async createAllocationRun(input: {
    examCycleCode: string;
    algorithmVersion: string;
    deterministicSeed: string;
    inputSnapshotHash: string;
    totalRequested: number;
  }) {
    const run: AllocationRunRecord = {
      id: crypto.randomUUID(),
      examCycleCode: input.examCycleCode,
      runNumber: this.runs.size + 1,
      algorithmVersion: input.algorithmVersion,
      deterministicSeed: input.deterministicSeed,
      inputSnapshotHash: input.inputSnapshotHash,
      status: 'QUEUED',
      totalRequested: input.totalRequested,
      totalAllocated: 0,
      totalWaitlisted: 0,
      totalUnallocated: 0,
      startedAt: null,
      completedAt: null,
      errorMessage: null,
      createdAt: new Date(),
    };
    this.runs.set(run.id, run);
    return run;
  }
  async updateAllocationRun(runId: string, patch: Partial<AllocationRunRecord>) {
    const existing = this.runs.get(runId)!;
    const updated = { ...existing, ...patch };
    this.runs.set(runId, updated);
    return updated;
  }
  async getAllocationRunById(runId: string) {
    return this.runs.get(runId) ?? null;
  }
  async getLatestAllocationRun(examCycleCode?: string) {
    const list = [...this.runs.values()].filter(
      (r) => !examCycleCode || r.examCycleCode === examCycleCode
    );
    return list[list.length - 1] ?? null;
  }
  async createSeatAllocation(input: Omit<SeatAllocationRecord, 'id' | 'allocatedAt' | 'releasedAt'>) {
    if (input.status === 'ALLOCATED') {
      for (const a of this.allocations.values()) {
        if (a.examCycleCode === input.examCycleCode && a.candidateId === input.candidateId && a.status === 'ALLOCATED') {
          throw new ConflictError('seat_alloc_one_active_per_candidate violated');
        }
      }
    }
    const rec: SeatAllocationRecord = {
      ...input,
      id: crypto.randomUUID(),
      allocatedAt: new Date(),
      releasedAt: null,
    };
    this.allocations.set(rec.id, rec);
    return rec;
  }
  async findActiveAllocationByCandidate(candidateId: string, examCycleCode?: string) {
    return (
      [...this.allocations.values()].find(
        (a) =>
          a.candidateId === candidateId &&
          (!examCycleCode || a.examCycleCode === examCycleCode) &&
          a.status === 'ALLOCATED'
      ) ?? null
    );
  }
  async findAllocationById(allocationId: string) {
    return this.allocations.get(allocationId) ?? null;
  }
  async listAllocationsByRun(runId: string) {
    return [...this.allocations.values()].filter((a) => a.runId === runId);
  }
  async findAdmitCardById(id: string) {
    return this.cards.get(id) ?? null;
  }
  async findActiveAdmitCardByCandidate(candidateId: string) {
    return (
      [...this.cards.values()].find(
        (c) => c.candidateId === candidateId && c.status === 'GENERATED'
      ) ?? null
    );
  }
  async findAdmitCardsByCandidate(candidateId: string) {
    return [...this.cards.values()].filter((c) => c.candidateId === candidateId);
  }
  async findAdmitCardByAllocationAndVersion(allocationId: string, version: number) {
    return (
      [...this.cards.values()].find(
        (c) => c.allocationId === allocationId && c.currentVersion === version
      ) ?? null
    );
  }
  async findAdmitCardByQrToken(token: string) {
    for (const card of this.cards.values()) {
      const revision = card.revisions.find((r) => r.qrToken === token);
      if (revision) {
        const allocation = this.allocations.get(card.allocationId)!;
        const req = this.candidates.get(`${allocation.examCycleCode}:${card.candidateId}`);
        return {
          card,
          revision,
          allocation,
          candidateName: req?.candidateName ?? 'Candidate',
        };
      }
    }
    return null;
  }
  async createOrActivateAdmitCard(input: {
    allocationId: string;
    candidateId: string;
    admitCardNumber: string;
    rollNumber: string;
    version: number;
    qrToken: string;
    photoVersion: number;
    storageBucket: string;
    storageObjectKey: string;
    checksumSha256: string;
    changeReason?: string;
  }) {
    const id = crypto.randomUUID();
    const now = new Date();
    const card: AdmitCardRecord = {
      id,
      allocationId: input.allocationId,
      candidateId: input.candidateId,
      admitCardNumber: input.version > 1 ? `${input.admitCardNumber}-V${input.version}` : input.admitCardNumber,
      rollNumber: input.version > 1 ? `${input.rollNumber}-V${input.version}` : input.rollNumber,
      currentVersion: input.version,
      qrToken: input.qrToken,
      qrVerifiedAt: null,
      status: 'GENERATED',
      photoVersion: input.photoVersion,
      generationError: null,
      retryCount: 0,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
      revisions: [
        {
          id: crypto.randomUUID(),
          admitCardId: id,
          version: input.version,
          storageBucket: input.storageBucket,
          storageObjectKey: input.storageObjectKey,
          checksumSha256: input.checksumSha256,
          photoVersion: input.photoVersion,
          qrToken: input.qrToken,
          status: 'GENERATED',
          changeReason: input.changeReason ?? null,
          issuedAt: now,
        },
      ],
    };
    this.cards.set(id, card);
    return card;
  }
  async markAdmitCardStatus(id: string, status: AdmitCardRecord['status']) {
    const card = this.cards.get(id)!;
    card.status = status;
    card.revisions = card.revisions.map((r) => ({ ...r, status }));
    return card;
  }
  async createBatchJob(input: {
    examCycleCode: string;
    allocationRunId: string;
    batchSize: number;
    totalQueued: number;
  }) {
    const job: AdmitCardBatchJobRecord = {
      id: crypto.randomUUID(),
      ...input,
      lastCheckpointCandidateId: null,
      totalGenerated: 0,
      totalFailed: 0,
      status: 'QUEUED',
      startedAt: null,
      completedAt: null,
      errorMessage: null,
      createdAt: new Date(),
    };
    this.batchJobs.set(job.id, job);
    return job;
  }
  async updateBatchJob(id: string, patch: Partial<AdmitCardBatchJobRecord>) {
    const job = { ...this.batchJobs.get(id)!, ...patch };
    this.batchJobs.set(id, job);
    return job;
  }
  async enqueueAdmitCardJobItem(input: {
    batchJobId: string | null;
    allocationId: string;
    candidateId: string;
    cardVersion: number;
    priority: AdmitCardJobItemRecord['priority'];
  }) {
    const key = `${input.allocationId}:${input.cardVersion}`;
    const existing = this.jobItems.get(key);
    if (existing) return existing;
    const item: AdmitCardJobItemRecord = {
      id: crypto.randomUUID(),
      ...input,
      status: 'PENDING',
      attempts: 0,
      lastError: null,
      createdAt: new Date(),
    };
    this.jobItems.set(key, item);
    return item;
  }
  async claimNextJobItems(limit: number) {
    return [...this.jobItems.values()].slice(0, limit);
  }
  async updateJobItemStatus(
    id: string,
    status: AdmitCardJobItemRecord['status'],
    extra?: { attempts?: number; lastError?: string | null }
  ) {
    for (const [k, v] of this.jobItems.entries()) {
      if (v.id === id) {
        const updated = {
          ...v,
          status,
          attempts: extra?.attempts ?? v.attempts,
          lastError: extra?.lastError ?? v.lastError,
        };
        this.jobItems.set(k, updated);
        return updated;
      }
    }
    throw new Error('Job item not found');
  }
  async listJobItemsByBatch(batchJobId: string) {
    return [...this.jobItems.values()].filter((j) => j.batchJobId === batchJobId);
  }
  async getSummary(): Promise<ExamOpsSummary> {
    const slots = [...this.slots.values()];
    const totalCapacity = slots.reduce((s, x) => s + x.totalSeats, 0);
    const totalSeatsUsed = slots.reduce((s, x) => s + x.allocatedSeats, 0);
    return {
      totalEligible: this.candidates.size,
      totalAllocated: [...this.allocations.values()].filter((a) => a.status === 'ALLOCATED').length,
      totalWaitlisted: [...this.allocations.values()].filter((a) => a.status === 'WAITLISTED').length,
      totalUnallocated: [...this.allocations.values()].filter((a) => a.status === 'UNALLOCATED').length,
      totalCapacity,
      totalSeatsUsed,
      utilizationPercent: totalCapacity > 0 ? Math.round((totalSeatsUsed / totalCapacity) * 1000) / 10 : 0,
      shiftSummary: [],
      latestRun: await this.getLatestAllocationRun(),
      admitCardStats: {
        pending: 0,
        generating: 0,
        generated: [...this.cards.values()].filter((c) => c.status === 'GENERATED').length,
        failed: 0,
        replaced: [...this.cards.values()].filter((c) => c.status === 'REPLACED').length,
      },
      failedJobsCount: [...this.jobItems.values()].filter((j) => j.status === 'FAILED').length,
    };
  }
  async enqueueOutboxEvent(event: DomainEvent) {
    this.outbox.push(event);
  }
  async listOutboxEvents() {
    return this.outbox;
  }
  async hasProcessedEvent(eventId: string, consumerName: string) {
    return this.inbox.has(`${consumerName}:${eventId}`);
  }
  async markEventProcessed(eventId: string, _eventType: string, consumerName: string) {
    this.inbox.add(`${consumerName}:${eventId}`);
  }
}

function makeSlot(overrides: Partial<AllocationCentreShiftInput> = {}): AllocationCentreShiftInput {
  return {
    centreId: 'c-1',
    centreCode: 'C001',
    centreName: 'Pune Govt Centre',
    centreAddress: 'Shivajinagar, Pune',
    districtCode: 'D1',
    shiftId: 's-1',
    shiftCode: 'D1-S1',
    examDateIso: '2027-01-10',
    shiftLabel: 'Morning Shift',
    startTime: '09:00',
    endTime: '11:00',
    hasGroundFloor: true,
    hasScribeRooms: true,
    totalSeats: 1,
    allocatedSeats: 0,
    accessibleSeats: 1,
    allocatedAccessibleSeats: 0,
    scribeSeats: 1,
    allocatedScribeSeats: 0,
    ...overrides,
  };
}

function makeCandidate(id: string, submittedAtIso: string, prefs: string[], extra = {}) {
  return {
    candidateId: id,
    applicationId: `app-${id}`,
    applicationNo: `PH-${id}`,
    examCycleCode: 'CSE-2026',
    submittedAtIso,
    isEligible: true,
    districtPreferences: prefs,
    requiresGroundFloor: false,
    requiresScribe: false,
    ...extra,
  };
}

describe('Phase 3 — Deterministic Seat Allocation (Tests 1–10)', () => {
  it('1-5. honors preference order 1 → 2 → 3, waitlists overflow, and never exceeds capacity', () => {
    const result = runDeterministicAllocation({
      centreShifts: [
        makeSlot({ centreId: 'c1', centreCode: 'C001', districtCode: 'D1', totalSeats: 1 }),
        makeSlot({ centreId: 'c2', centreCode: 'C002', districtCode: 'D2', totalSeats: 1 }),
        makeSlot({ centreId: 'c3', centreCode: 'C003', districtCode: 'D3', totalSeats: 1 }),
      ],
      candidates: [
        makeCandidate('c1', '2026-12-01T10:00:00Z', ['D1', 'D2', 'D3']),
        makeCandidate('c2', '2026-12-01T10:01:00Z', ['D1', 'D2', 'D3']),
        makeCandidate('c3', '2026-12-01T10:02:00Z', ['D1', 'D2', 'D3']),
        makeCandidate('c4', '2026-12-01T10:03:00Z', ['D1', 'D2', 'D3']),
      ],
    });

    expect(result.decisions[0]).toMatchObject({ candidateId: 'c1', districtCode: 'D1', preferenceRankUsed: 1, status: 'ALLOCATED' });
    expect(result.decisions[1]).toMatchObject({ candidateId: 'c2', districtCode: 'D2', preferenceRankUsed: 2, status: 'ALLOCATED' });
    expect(result.decisions[2]).toMatchObject({ candidateId: 'c3', districtCode: 'D3', preferenceRankUsed: 3, status: 'ALLOCATED' });
    expect(result.decisions[3]).toMatchObject({ candidateId: 'c4', status: 'WAITLISTED' });
    expect(result.decisions[3]?.failureReason).toContain('CAPACITY_FULL');

    for (const cap of result.remainingCapacities) {
      expect(cap.allocatedSeats).toBeLessThanOrEqual(cap.totalSeats);
    }
  });

  it('6-7. respects ground-floor and scribe accessibility requirements', () => {
    const result = runDeterministicAllocation({
      centreShifts: [
        makeSlot({
          centreId: 'c-no-gf',
          centreCode: 'C001',
          districtCode: 'D1',
          totalSeats: 10,
          hasGroundFloor: false,
          accessibleSeats: 0,
          hasScribeRooms: false,
          scribeSeats: 0,
        }),
        makeSlot({
          centreId: 'c-ok',
          centreCode: 'C002',
          districtCode: 'D2',
          totalSeats: 10,
          hasGroundFloor: true,
          accessibleSeats: 5,
          hasScribeRooms: true,
          scribeSeats: 5,
        }),
      ],
      candidates: [
        makeCandidate('pwbd-1', '2026-12-01T10:00:00Z', ['D1', 'D2', 'D3'], {
          requiresGroundFloor: true,
          requiresScribe: true,
        }),
      ],
    });

    expect(result.decisions[0]).toMatchObject({
      candidateId: 'pwbd-1',
      districtCode: 'D2',
      assignedGroundFloor: true,
      assignedScribeRoom: true,
      preferenceRankUsed: 2,
      status: 'ALLOCATED',
    });
  });

  it('8-9. assigns exactly one active seat and produces identical output on unchanged rerun', () => {
    const input = {
      centreShifts: [
        makeSlot({ centreId: 'c1', centreCode: 'C001', districtCode: 'D1', totalSeats: 5 }),
      ],
      candidates: [
        makeCandidate('cand-b', '2026-12-01T10:00:00Z', ['D1']),
        makeCandidate('cand-a', '2026-12-01T10:00:00Z', ['D1']), // tie-breaker: candidateId ASC
      ],
    };

    const run1 = runDeterministicAllocation(input);
    const run2 = runDeterministicAllocation(input);
    expect(run1.inputSnapshotHash).toBe(run2.inputSnapshotHash);
    expect(run1.decisions).toEqual(run2.decisions);
    expect(run1.decisions[0]?.candidateId).toBe('cand-a');
    expect(run1.decisions[1]?.candidateId).toBe('cand-b');
  });

  it('10. prevents concurrent overlapping allocation runs', async () => {
    const repo = new InMemoryExamOpsTestRepo();
    repo.slots.set('c-1:s-1', makeSlot({ totalSeats: 5 }));
    repo.candidates.set('CSE-2026:cand-1', {
      id: 'req-1',
      candidateName: 'Aarav',
      registrationNo: 'REG-1',
      photoVersion: 1,
      photoObjectKey: null,
      ...makeCandidate('cand-1', '2026-12-01T10:00:00Z', ['D1']),
    });
    const active = await repo.createAllocationRun({
      examCycleCode: 'CSE-2026',
      algorithmVersion: 'v2',
      deterministicSeed: 'seed',
      inputSnapshotHash: 'hash',
      totalRequested: 1,
    });
    await repo.updateAllocationRun(active.id, { status: 'RUNNING' });

    const service = new AllocationAdmitCardService(repo, new FakePdfUploader());
    await expect(
      service.triggerAllocationRun({ examCycleCode: 'CSE-2026' }, 'corr-1')
    ).rejects.toThrow(ConflictError);
  });
});

describe('Phase 3 — Admit Cards, Reissue, QR Security & Worker Recovery (Tests 11–16)', () => {
  it('11, 13, 14 & 15. idempotent generation, reissue invalidates old QR, and download ownership guard', async () => {
    process.env.ALLOW_GATEWAY_AUTH_HEADERS = 'true';
    const repo = new InMemoryExamOpsTestRepo();
    const uploader = new FakePdfUploader();
    repo.slots.set('c-1:s-1', makeSlot({ totalSeats: 5 }));
    repo.candidates.set('CSE-2026:cand-1', {
      id: 'req-1',
      candidateName: 'Ananya Deshmukh',
      registrationNo: 'REG-101',
      photoVersion: 1,
      photoObjectKey: 'photos/v1.jpg',
      ...makeCandidate('cand-1', '2026-12-01T10:00:00Z', ['D1']),
    });

    const service = new AllocationAdmitCardService(repo, uploader);
    await service.triggerAllocationRun(
      { examCycleCode: 'CSE-2026', triggerBulkAdmitCards: true },
      'corr-alloc'
    );

    const jobs = await repo.claimNextJobItems(10);
    expect(jobs).toHaveLength(1);

    // 11. Duplicate generation call does not create duplicate active card
    const gen1 = await service.generateAdmitCardForJob(jobs[0]!, 'corr-gen-1');
    const genDup = await service.generateAdmitCardForJob(jobs[0]!, 'corr-gen-2');
    expect(gen1.skippedDuplicate).toBe(false);
    expect(genDup.skippedDuplicate).toBe(true);
    expect(genDup.card.id).toBe(gen1.card.id);

    const oldQr = gen1.card.qrToken;

    // 13 & 14. Reissue card increments version, invalidates old card & old QR returns invalid
    const reissued = await service.reissueAdmitCard(
      { candidateId: 'cand-1', reason: 'Updated candidate photograph', newPhotoVersion: 2 },
      'corr-reissue'
    );
    expect(reissued.previousCardVersion).toBe(1);
    expect(reissued.newCardVersion).toBe(2);
    expect(reissued.card.photoVersion).toBe(2);

    const app = createApp({ repository: repo, uploader });
    const oldVerify = await request(app).get(`/api/admit-cards/verify/${oldQr}`);
    expect(oldVerify.status).toBe(200);
    expect(oldVerify.body.data.valid).toBe(false);

    const newVerify = await request(app).get(`/api/admit-cards/verify/${reissued.card.qrToken}`);
    expect(newVerify.status).toBe(200);
    expect(newVerify.body.data.valid).toBe(true);
    expect(newVerify.body.data.candidateNameMasked).toBe('An**** De****');
    expect(newVerify.body.data.email).toBeUndefined();
    expect(newVerify.body.data.phone).toBeUndefined();

    // 15. Candidate cannot download another candidate's admit card
    const otherAttempt = await request(app)
      .get(`/api/admit-cards/${reissued.card.id}/download`)
      .set('x-user-id', 'other-candidate')
      .set('x-user-role', 'CANDIDATE');
    expect(otherAttempt.status).toBe(403);

    const ownerAttempt = await request(app)
      .get(`/api/admit-cards/${reissued.card.id}/download`)
      .set('x-user-id', 'cand-1')
      .set('x-user-role', 'CANDIDATE');
    expect(ownerAttempt.status).toBe(200);
    expect(ownerAttempt.body.data.downloadUrl).toContain('admit-cards/');
    delete process.env.ALLOW_GATEWAY_AUTH_HEADERS;
  });

  it('12 & 16. worker crash/restart resumes without gaps and retries transient PDF failures', async () => {
    const logger = createLogger({ service: 'test-worker', level: 'error', writer: () => undefined });
    const makeJob = (id: string): WorkerAdmitCardJob => ({
      id: `job-${id}`,
      batchJobId: 'batch-1',
      allocationId: `alloc-${id}`,
      candidateId: id,
      candidateName: `Candidate ${id}`,
      registrationNo: `REG-${id}`,
      applicationNo: `APP-${id}`,
      examCycleCode: 'CSE-2026',
      examDate: '2027-01-10',
      shiftLabel: 'Morning Shift',
      reportingTime: '08:00 AM',
      examTime: '09:00 – 11:00',
      centreName: 'Pune Govt Centre',
      centreCode: 'C001',
      centreAddress: 'Shivajinagar, Pune',
      roomCode: 'RM-01',
      seatNumber: `RM-01-${id}`,
      requiresGroundFloor: false,
      requiresScribe: false,
      photoVersion: 1,
      cardVersion: 1,
      priority: 'NORMAL',
      status: 'PENDING',
      attempts: 0,
      lastError: null,
    });

    const generatedKeys = new Set<string>();
    const stored = new Set<string>();
    let failOnce = true;

    // First run crashes after 1 card and simulates 1 transient failure that retries cleanly
    const pass1 = await processAdmitCardBatch({
      jobs: [makeJob('c1'), makeJob('c2'), makeJob('c3')],
      batchSize: 2,
      maxRetries: 3,
      logger,
      existingGeneratedKeys: generatedKeys,
      stopAfterProcessed: 1,
      shouldFailAttempt: (job, attempt) => {
        if (job.candidateId === 'c1' && attempt === 1 && failOnce) {
          failOnce = false;
          return true;
        }
        return false;
      },
      onArtifactStored: async (artifact) => {
        stored.add(artifact.candidateId);
      },
    });
    expect(pass1.interrupted).toBe(true);
    expect(pass1.processed).toBe(1);

    // Restart resumes from persisted generatedKeys without skipping or duplicating
    const pass2 = await processAdmitCardBatch({
      jobs: [makeJob('c1'), makeJob('c2'), makeJob('c3')],
      batchSize: 2,
      maxRetries: 3,
      logger,
      existingGeneratedKeys: generatedKeys,
      onArtifactStored: async (artifact) => {
        stored.add(artifact.candidateId);
      },
    });
    expect(pass2.skippedDuplicates).toBe(1);
    expect(pass2.processed).toBe(2);
    expect(stored.size).toBe(3);
  });
});
