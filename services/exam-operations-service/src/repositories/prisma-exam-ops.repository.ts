import { ServiceUnavailableError, type AllocationCentreShiftInput, type DomainEvent } from '@parikshahub/shared';
import { Prisma, type PrismaClient } from '../generated/prisma-client';
import type {
  AdmitCardBatchJobRecord,
  AdmitCardJobItemRecord,
  AdmitCardRecord,
  AllocationRunRecord,
  CandidateReqRecord,
  ExamOpsRepository,
  ExamOpsSummary,
  SeatAllocationRecord,
} from './exam-ops.repository';

function mapRun(row: Prisma.AllocationRunGetPayload<object>): AllocationRunRecord {
  return { ...row };
}

function mapAllocation(
  row: Prisma.SeatAllocationGetPayload<{
    include: { centre: { include: { district: true } }; shift: true };
  }>
): SeatAllocationRecord {
  return {
    id: row.id,
    examCycleCode: row.examCycleCode,
    runId: row.runId,
    applicationId: row.applicationId,
    candidateId: row.candidateId,
    centreId: row.centreId,
    centreCode: row.centre?.centreCode ?? null,
    centreName: row.centre?.name ?? null,
    centreAddress: row.centre?.address ?? null,
    districtCode: row.centre?.district.code ?? null,
    shiftId: row.shiftId,
    shiftCode: row.shift?.shiftCode ?? null,
    shiftLabel: row.shift?.label ?? null,
    examDate: row.shift ? row.shift.examDate.toISOString().slice(0, 10) : null,
    reportingTime: row.shift?.reportingTime ?? null,
    examTime: row.shift ? `${row.shift.startTime} – ${row.shift.endTime}` : null,
    roomCode: row.roomCode,
    seatNumber: row.seatNumber,
    assignedGroundFloor: row.assignedGroundFloor,
    assignedScribeRoom: row.assignedScribeRoom,
    preferenceRankUsed: row.preferenceRankUsed,
    status: row.status,
    failureReason: row.failureReason,
    reallocationReason: row.reallocationReason,
    allocatedAt: row.allocatedAt,
    releasedAt: row.releasedAt,
  };
}

function mapAdmitCard(
  row: Prisma.AdmitCardGetPayload<{ include: { revisions: true } }>
): AdmitCardRecord {
  return {
    ...row,
    revisions: row.revisions.map((r) => ({ ...r })),
  };
}

/**
 * Production PostgreSQL + Prisma repository for `exam-operations-service`.
 * Strictly accesses only `parikshahub_exam_ops`.
 */
export class PrismaExamOpsRepository implements ExamOpsRepository {
  constructor(private readonly prisma: PrismaClient | null) {}

  private requireClient(): PrismaClient {
    if (!this.prisma) {
      throw new ServiceUnavailableError(
        'PostgreSQL DATABASE_URL is not configured for exam-operations-service'
      );
    }
    return this.prisma;
  }

  async withTransaction<T>(fn: (repo: ExamOpsRepository) => Promise<T>): Promise<T> {
    const prisma = this.requireClient();
    return prisma.$transaction((tx) =>
      fn(new PrismaExamOpsRepository(tx as unknown as PrismaClient))
    );
  }

  async listCandidateRequirements(examCycleCode: string): Promise<CandidateReqRecord[]> {
    const rows = await this.requireClient().candidateAccessibilityRequirement.findMany({
      where: { examCycleCode },
      orderBy: [{ submittedAt: 'asc' }, { candidateId: 'asc' }],
    });
    return rows.map((r) => ({
      id: r.id,
      candidateId: r.candidateId,
      applicationId: r.applicationId,
      applicationNo: r.applicationNo,
      examCycleCode: r.examCycleCode,
      submittedAtIso: r.submittedAt.toISOString(),
      isEligible: r.isEligible,
      districtPreferences: r.districtPreferences,
      requiresGroundFloor: r.requiresGroundFloor,
      requiresScribe: r.requiresScribe,
      candidateName: r.candidateName,
      registrationNo: r.registrationNo,
      photoVersion: r.photoVersion,
      photoObjectKey: r.photoObjectKey,
    }));
  }

  async getCandidateRequirementByCandidate(
    examCycleCode: string,
    candidateId: string
  ): Promise<CandidateReqRecord | null> {
    const r = await this.requireClient().candidateAccessibilityRequirement.findUnique({
      where: { examCycleCode_candidateId: { examCycleCode, candidateId } },
    });
    if (!r) return null;
    return {
      id: r.id,
      candidateId: r.candidateId,
      applicationId: r.applicationId,
      applicationNo: r.applicationNo,
      examCycleCode: r.examCycleCode,
      submittedAtIso: r.submittedAt.toISOString(),
      isEligible: r.isEligible,
      districtPreferences: r.districtPreferences,
      requiresGroundFloor: r.requiresGroundFloor,
      requiresScribe: r.requiresScribe,
      candidateName: r.candidateName,
      registrationNo: r.registrationNo,
      photoVersion: r.photoVersion,
      photoObjectKey: r.photoObjectKey,
    };
  }

  async updateCandidatePhotoVersion(
    examCycleCode: string,
    candidateId: string,
    newPhotoVersion: number,
    newPhotoObjectKey?: string
  ): Promise<CandidateReqRecord> {
    const r = await this.requireClient().candidateAccessibilityRequirement.update({
      where: { examCycleCode_candidateId: { examCycleCode, candidateId } },
      data: {
        photoVersion: newPhotoVersion,
        ...(newPhotoObjectKey ? { photoObjectKey: newPhotoObjectKey } : {}),
      },
    });
    return {
      id: r.id,
      candidateId: r.candidateId,
      applicationId: r.applicationId,
      applicationNo: r.applicationNo,
      examCycleCode: r.examCycleCode,
      submittedAtIso: r.submittedAt.toISOString(),
      isEligible: r.isEligible,
      districtPreferences: r.districtPreferences,
      requiresGroundFloor: r.requiresGroundFloor,
      requiresScribe: r.requiresScribe,
      candidateName: r.candidateName,
      registrationNo: r.registrationNo,
      photoVersion: r.photoVersion,
      photoObjectKey: r.photoObjectKey,
    };
  }

  async listCentreShifts(filter?: {
    examCycleCode?: string;
    districtCode?: string;
    shiftCode?: string;
  }): Promise<AllocationCentreShiftInput[]> {
    const rows = await this.requireClient().centreCapacity.findMany({
      where: {
        ...(filter?.examCycleCode ? { shift: { examCycleCode: filter.examCycleCode } } : {}),
        ...(filter?.shiftCode ? { shift: { shiftCode: filter.shiftCode } } : {}),
        ...(filter?.districtCode ? { centre: { district: { code: filter.districtCode } } } : {}),
      },
      include: {
        centre: { include: { district: true } },
        shift: true,
      },
      orderBy: [{ centre: { centreCode: 'asc' } }, { shift: { shiftCode: 'asc' } }],
    });
    return rows.map((row) => ({
      centreId: row.centreId,
      centreCode: row.centre.centreCode,
      centreName: row.centre.name,
      centreAddress: row.centre.address,
      districtCode: row.centre.district.code,
      shiftId: row.shiftId,
      shiftCode: row.shift.shiftCode,
      examDateIso: row.shift.examDate.toISOString().slice(0, 10),
      shiftLabel: row.shift.label,
      startTime: row.shift.startTime,
      endTime: row.shift.endTime,
      hasGroundFloor: row.centre.hasGroundFloor,
      hasScribeRooms: row.centre.hasScribeRooms,
      totalSeats: row.totalSeats,
      allocatedSeats: row.allocatedSeats,
      accessibleSeats: row.accessibleSeats,
      allocatedAccessibleSeats: row.allocatedAccessibleSeats,
      scribeSeats: row.scribeSeats,
      allocatedScribeSeats: row.allocatedScribeSeats,
    }));
  }

  async updateCentreCapacities(
    updates: Array<{
      centreId: string;
      shiftId: string;
      allocatedSeats: number;
      allocatedAccessibleSeats: number;
      allocatedScribeSeats: number;
    }>
  ): Promise<void> {
    const prisma = this.requireClient();
    for (const u of updates) {
      await prisma.centreCapacity.update({
        where: { centreId_shiftId: { centreId: u.centreId, shiftId: u.shiftId } },
        data: {
          allocatedSeats: u.allocatedSeats,
          allocatedAccessibleSeats: u.allocatedAccessibleSeats,
          allocatedScribeSeats: u.allocatedScribeSeats,
        },
      });
    }
  }

  async findActiveAllocationRun(examCycleCode: string): Promise<AllocationRunRecord | null> {
    const row = await this.requireClient().allocationRun.findFirst({
      where: { examCycleCode, status: { in: ['QUEUED', 'RUNNING'] } },
    });
    return row ? mapRun(row) : null;
  }

  async createAllocationRun(input: {
    examCycleCode: string;
    algorithmVersion: string;
    deterministicSeed: string;
    inputSnapshotHash: string;
    totalRequested: number;
  }): Promise<AllocationRunRecord> {
    const prisma = this.requireClient();
    const last = await prisma.allocationRun.findFirst({
      where: { examCycleCode: input.examCycleCode },
      orderBy: { runNumber: 'desc' },
    });
    const created = await prisma.allocationRun.create({
      data: {
        examCycleCode: input.examCycleCode,
        runNumber: (last?.runNumber ?? 0) + 1,
        algorithmVersion: input.algorithmVersion,
        deterministicSeed: input.deterministicSeed,
        inputSnapshotHash: input.inputSnapshotHash,
        totalRequested: input.totalRequested,
        status: 'QUEUED',
      },
    });
    return mapRun(created);
  }

  async updateAllocationRun(
    runId: string,
    patch: Partial<{
      status: AllocationRunRecord['status'];
      totalAllocated: number;
      totalWaitlisted: number;
      totalUnallocated: number;
      inputSnapshotHash: string;
      startedAt: Date;
      completedAt: Date;
      errorMessage: string | null;
    }>
  ): Promise<AllocationRunRecord> {
    return mapRun(
      await this.requireClient().allocationRun.update({ where: { id: runId }, data: patch })
    );
  }

  async getAllocationRunById(runId: string): Promise<AllocationRunRecord | null> {
    const row = await this.requireClient().allocationRun.findUnique({ where: { id: runId } });
    return row ? mapRun(row) : null;
  }

  async getLatestAllocationRun(examCycleCode?: string): Promise<AllocationRunRecord | null> {
    const row = await this.requireClient().allocationRun.findFirst({
      where: examCycleCode ? { examCycleCode } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return row ? mapRun(row) : null;
  }

  async createSeatAllocation(
    input: Omit<SeatAllocationRecord, 'id' | 'allocatedAt' | 'releasedAt'>
  ): Promise<SeatAllocationRecord> {
    const created = await this.requireClient().seatAllocation.create({
      data: {
        examCycleCode: input.examCycleCode,
        runId: input.runId,
        applicationId: input.applicationId,
        candidateId: input.candidateId,
        centreId: input.centreId,
        shiftId: input.shiftId,
        roomCode: input.roomCode,
        seatNumber: input.seatNumber,
        assignedGroundFloor: input.assignedGroundFloor,
        assignedScribeRoom: input.assignedScribeRoom,
        preferenceRankUsed: input.preferenceRankUsed,
        status: input.status,
        failureReason: input.failureReason,
        reallocationReason: input.reallocationReason,
      },
      include: { centre: { include: { district: true } }, shift: true },
    });
    return mapAllocation(created);
  }

  async findActiveAllocationByCandidate(
    candidateId: string,
    examCycleCode?: string
  ): Promise<SeatAllocationRecord | null> {
    const row = await this.requireClient().seatAllocation.findFirst({
      where: {
        candidateId,
        ...(examCycleCode ? { examCycleCode } : {}),
        status: 'ALLOCATED',
      },
      include: { centre: { include: { district: true } }, shift: true },
    });
    return row ? mapAllocation(row) : null;
  }

  async findAllocationById(allocationId: string): Promise<SeatAllocationRecord | null> {
    const row = await this.requireClient().seatAllocation.findUnique({
      where: { id: allocationId },
      include: { centre: { include: { district: true } }, shift: true },
    });
    return row ? mapAllocation(row) : null;
  }

  async listAllocationsByRun(runId: string): Promise<SeatAllocationRecord[]> {
    const rows = await this.requireClient().seatAllocation.findMany({
      where: { runId },
      include: { centre: { include: { district: true } }, shift: true },
    });
    return rows.map(mapAllocation);
  }

  async findAdmitCardById(id: string): Promise<AdmitCardRecord | null> {
    const row = await this.requireClient().admitCard.findUnique({
      where: { id },
      include: { revisions: { orderBy: { version: 'desc' } } },
    });
    return row ? mapAdmitCard(row) : null;
  }

  async findActiveAdmitCardByCandidate(candidateId: string): Promise<AdmitCardRecord | null> {
    const row = await this.requireClient().admitCard.findFirst({
      where: { candidateId, status: 'GENERATED' },
      include: { revisions: { orderBy: { version: 'desc' } } },
      orderBy: { currentVersion: 'desc' },
    });
    return row ? mapAdmitCard(row) : null;
  }

  async findAdmitCardsByCandidate(candidateId: string): Promise<AdmitCardRecord[]> {
    const rows = await this.requireClient().admitCard.findMany({
      where: { candidateId },
      include: { revisions: { orderBy: { version: 'desc' } } },
      orderBy: { currentVersion: 'desc' },
    });
    return rows.map(mapAdmitCard);
  }

  async findAdmitCardByAllocationAndVersion(
    allocationId: string,
    version: number
  ): Promise<AdmitCardRecord | null> {
    const row = await this.requireClient().admitCard.findFirst({
      where: { allocationId, currentVersion: version },
      include: { revisions: { orderBy: { version: 'desc' } } },
    });
    return row ? mapAdmitCard(row) : null;
  }

  async findAdmitCardByQrToken(token: string) {
    const rev = await this.requireClient().admitCardRevision.findUnique({
      where: { qrToken: token },
      include: {
        admitCard: {
          include: {
            revisions: true,
            allocation: {
              include: { centre: { include: { district: true } }, shift: true },
            },
          },
        },
      },
    });
    if (!rev) return null;
    const req = await this.requireClient().candidateAccessibilityRequirement.findUnique({
      where: {
        examCycleCode_candidateId: {
          examCycleCode: rev.admitCard.allocation.examCycleCode,
          candidateId: rev.admitCard.candidateId,
        },
      },
    });
    return {
      card: mapAdmitCard(rev.admitCard),
      revision: { ...rev },
      allocation: mapAllocation(rev.admitCard.allocation),
      candidateName: req?.candidateName ?? 'Candidate',
    };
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
  }): Promise<AdmitCardRecord> {
    const prisma = this.requireClient();
    const created = await prisma.admitCard.create({
      data: {
        allocationId: input.allocationId,
        candidateId: input.candidateId,
        admitCardNumber:
          input.version > 1 ? `${input.admitCardNumber}-V${input.version}` : input.admitCardNumber,
        rollNumber: input.version > 1 ? `${input.rollNumber}-V${input.version}` : input.rollNumber,
        currentVersion: input.version,
        qrToken: input.qrToken,
        status: 'GENERATED',
        photoVersion: input.photoVersion,
        generatedAt: new Date(),
        revisions: {
          create: {
            version: input.version,
            storageBucket: input.storageBucket,
            storageObjectKey: input.storageObjectKey,
            checksumSha256: input.checksumSha256,
            photoVersion: input.photoVersion,
            qrToken: input.qrToken,
            status: 'GENERATED',
            changeReason: input.changeReason,
          },
        },
      },
      include: { revisions: true },
    });
    return mapAdmitCard(created);
  }

  async markAdmitCardStatus(
    id: string,
    status: AdmitCardRecord['status'],
    extra?: { generationError?: string | null; retryCount?: number }
  ): Promise<AdmitCardRecord> {
    const updated = await this.requireClient().admitCard.update({
      where: { id },
      data: {
        status,
        ...(extra?.generationError !== undefined ? { generationError: extra.generationError } : {}),
        ...(extra?.retryCount !== undefined ? { retryCount: extra.retryCount } : {}),
        revisions: {
          updateMany: {
            where: {},
            data: { status },
          },
        },
      },
      include: { revisions: true },
    });
    return mapAdmitCard(updated);
  }

  async createBatchJob(input: {
    examCycleCode: string;
    allocationRunId: string;
    batchSize: number;
    totalQueued: number;
  }): Promise<AdmitCardBatchJobRecord> {
    return this.requireClient().admitCardBatchJob.create({ data: input });
  }

  async updateBatchJob(
    id: string,
    patch: Partial<{
      lastCheckpointCandidateId: string | null;
      totalGenerated: number;
      totalFailed: number;
      status: AdmitCardBatchJobRecord['status'];
      startedAt: Date;
      completedAt: Date;
      errorMessage: string | null;
    }>
  ): Promise<AdmitCardBatchJobRecord> {
    return this.requireClient().admitCardBatchJob.update({ where: { id }, data: patch });
  }

  async enqueueAdmitCardJobItem(input: {
    batchJobId: string | null;
    allocationId: string;
    candidateId: string;
    cardVersion: number;
    priority: AdmitCardJobItemRecord['priority'];
  }): Promise<AdmitCardJobItemRecord> {
    return this.requireClient().admitCardJobItem.upsert({
      where: {
        allocationId_cardVersion: {
          allocationId: input.allocationId,
          cardVersion: input.cardVersion,
        },
      },
      create: {
        batchJobId: input.batchJobId,
        allocationId: input.allocationId,
        candidateId: input.candidateId,
        cardVersion: input.cardVersion,
        priority: input.priority,
        status: 'PENDING',
      },
      update: {},
    });
  }

  async claimNextJobItems(limit: number): Promise<AdmitCardJobItemRecord[]> {
    return this.requireClient().admitCardJobItem.findMany({
      where: { status: { in: ['PENDING', 'FAILED'] } },
      // HIGH_PRIORITY_REISSUE sorts before NORMAL
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
      take: limit,
    });
  }

  async updateJobItemStatus(
    id: string,
    status: AdmitCardJobItemRecord['status'],
    extra?: { attempts?: number; lastError?: string | null }
  ): Promise<AdmitCardJobItemRecord> {
    return this.requireClient().admitCardJobItem.update({
      where: { id },
      data: {
        status,
        ...(extra?.attempts !== undefined ? { attempts: extra.attempts } : {}),
        ...(extra?.lastError !== undefined ? { lastError: extra.lastError } : {}),
      },
    });
  }

  async listJobItemsByBatch(batchJobId: string): Promise<AdmitCardJobItemRecord[]> {
    return this.requireClient().admitCardJobItem.findMany({ where: { batchJobId } });
  }

  async getSummary(examCycleCode?: string): Promise<ExamOpsSummary> {
    const prisma = this.requireClient();
    const [eligible, allocated, waitlisted, unallocated, capacities, latestRun, cardCounts, failedJobs] =
      await Promise.all([
        prisma.candidateAccessibilityRequirement.count({
          where: { ...(examCycleCode ? { examCycleCode } : {}), isEligible: true },
        }),
        prisma.seatAllocation.count({
          where: { ...(examCycleCode ? { examCycleCode } : {}), status: 'ALLOCATED' },
        }),
        prisma.seatAllocation.count({
          where: { ...(examCycleCode ? { examCycleCode } : {}), status: 'WAITLISTED' },
        }),
        prisma.seatAllocation.count({
          where: { ...(examCycleCode ? { examCycleCode } : {}), status: 'UNALLOCATED' },
        }),
        prisma.centreCapacity.findMany({
          where: examCycleCode ? { shift: { examCycleCode } } : undefined,
          include: { shift: true },
        }),
        this.getLatestAllocationRun(examCycleCode),
        prisma.admitCard.groupBy({ by: ['status'], _count: { _all: true } }),
        prisma.admitCardJobItem.count({ where: { status: 'FAILED' } }),
      ]);

    const shiftMap = new Map<
      string,
      { shiftCode: string; shiftLabel: string; examDate: string; totalSeats: number; allocatedSeats: number }
    >();
    let totalCapacity = 0;
    let totalSeatsUsed = 0;
    for (const cap of capacities) {
      totalCapacity += cap.totalSeats;
      totalSeatsUsed += cap.allocatedSeats;
      const entry = shiftMap.get(cap.shift.shiftCode) ?? {
        shiftCode: cap.shift.shiftCode,
        shiftLabel: cap.shift.label,
        examDate: cap.shift.examDate.toISOString().slice(0, 10),
        totalSeats: 0,
        allocatedSeats: 0,
      };
      entry.totalSeats += cap.totalSeats;
      entry.allocatedSeats += cap.allocatedSeats;
      shiftMap.set(cap.shift.shiftCode, entry);
    }

    const byStatus = (s: string) => cardCounts.find((c) => c.status === s)?._count._all ?? 0;

    return {
      totalEligible: eligible,
      totalAllocated: allocated,
      totalWaitlisted: waitlisted,
      totalUnallocated: unallocated,
      totalCapacity,
      totalSeatsUsed,
      utilizationPercent: totalCapacity > 0 ? Math.round((totalSeatsUsed / totalCapacity) * 1000) / 10 : 0,
      shiftSummary: [...shiftMap.values()].map((s) => ({
        ...s,
        utilizationPercent: s.totalSeats > 0 ? Math.round((s.allocatedSeats / s.totalSeats) * 1000) / 10 : 0,
      })),
      latestRun,
      admitCardStats: {
        pending: byStatus('PENDING'),
        generating: byStatus('GENERATING'),
        generated: byStatus('GENERATED'),
        failed: byStatus('FAILED'),
        replaced: byStatus('REPLACED'),
      },
      failedJobsCount: failedJobs,
    };
  }

  async enqueueOutboxEvent(event: DomainEvent): Promise<void> {
    await this.requireClient().outboxEvent.create({
      data: {
        eventId: event.eventId,
        eventType: event.eventType,
        eventVersion: event.eventVersion,
        aggregateId: event.aggregateId,
        correlationId: event.correlationId,
        payload: event.payload as Prisma.InputJsonValue,
        occurredAt: new Date(event.occurredAt),
      },
    });
  }

  async listOutboxEvents(): Promise<DomainEvent[]> {
    const rows = await this.requireClient().outboxEvent.findMany({ orderBy: { occurredAt: 'asc' } });
    return rows.map((r) => ({
      eventId: r.eventId,
      eventType: r.eventType as DomainEvent['eventType'],
      eventVersion: r.eventVersion,
      occurredAt: r.occurredAt.toISOString(),
      correlationId: r.correlationId,
      aggregateId: r.aggregateId,
      payload: r.payload as Record<string, unknown>,
    }));
  }

  async hasProcessedEvent(eventId: string, consumerName: string): Promise<boolean> {
    const row = await this.requireClient().inboxEvent.findUnique({
      where: { eventId_consumerName: { eventId, consumerName } },
    });
    return Boolean(row);
  }

  async markEventProcessed(eventId: string, eventType: string, consumerName: string): Promise<void> {
    await this.requireClient().inboxEvent.upsert({
      where: { eventId_consumerName: { eventId, consumerName } },
      create: { eventId, eventType, consumerName },
      update: {},
    });
  }
}
