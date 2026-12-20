import crypto from 'node:crypto';
import {
  BadRequestError,
  ConflictError,
  EVENT_TYPES,
  ForbiddenError,
  NotFoundError,
  STORAGE_BUCKETS,
  createDomainEvent,
  createQrVerificationToken,
  generateAdmitCardPdf,
  maskCandidateName,
  runDeterministicAllocation,
  type AuthPrincipal,
} from '@parikshahub/shared';
import type {
  AdmitCardBatchJobRecord,
  AdmitCardJobItemRecord,
  AdmitCardRecord,
  AllocationRunRecord,
  ExamOpsRepository,
  ExamOpsSummary,
  SeatAllocationRecord,
} from '../repositories/exam-ops.repository';

export interface PdfObjectUploader {
  putPdf(params: {
    bucket: string;
    objectKey: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<void>;
  getPresignedDownloadUrl(params: {
    bucket: string;
    objectKey: string;
    expiresInSeconds: number;
  }): Promise<string>;
}

/**
 * Core Phase 3 Domain Service:
 * - Deterministic Seat Allocation (concurrency-safe, idempotent, accessible)
 * - Chunk-based Bulk Admit Card Generation with Checkpointing & Recovery
 * - High-Priority Individual Admit Card Reissue (invalidates previous card & QR)
 * - Safe Public QR Verification (no PII leakage)
 * - Authorized Download Guard (prevents cross-candidate access)
 */
export class AllocationAdmitCardService {
  constructor(
    private readonly repository: ExamOpsRepository,
    private readonly uploader: PdfObjectUploader
  ) {}

  async triggerAllocationRun(
    input: {
      examCycleCode: string;
      deterministicSeed?: string;
      waitlistWhenPreferencesFull?: boolean;
      triggerBulkAdmitCards?: boolean;
      admitCardBatchSize?: number;
    },
    correlationId: string
  ): Promise<{
    run: AllocationRunRecord;
    idempotentReuse: boolean;
    batchJob: AdmitCardBatchJobRecord | null;
  }> {
    return this.repository.withTransaction(async (repo) => {
      // Prevent concurrent overlapping allocation runs for the same cycle
      const activeRun = await repo.findActiveAllocationRun(input.examCycleCode);
      if (activeRun) {
        throw new ConflictError(
          `An allocation run (${activeRun.id}) is already in progress for ${input.examCycleCode}`
        );
      }

      const candidates = await repo.listCandidateRequirements(input.examCycleCode);
      const centreShifts = await repo.listCentreShifts({ examCycleCode: input.examCycleCode });

      if (candidates.length === 0) {
        throw new BadRequestError(
          `No candidate records found for exam cycle ${input.examCycleCode}`
        );
      }

      const seed = input.deterministicSeed ?? `seed-${input.examCycleCode}-v2`;
      const result = runDeterministicAllocation({
        candidates,
        centreShifts,
        waitlistWhenPreferencesFull: input.waitlistWhenPreferencesFull ?? true,
      });

      // Deterministic idempotency: if latest completed run has the exact same input snapshot,
      // return it without creating duplicate seat allocations.
      const latestRun = await repo.getLatestAllocationRun(input.examCycleCode);
      if (
        latestRun &&
        latestRun.status === 'COMPLETED' &&
        latestRun.inputSnapshotHash === result.inputSnapshotHash
      ) {
        return {
          run: latestRun,
          idempotentReuse: true,
          batchJob: null,
        };
      }

      const run = await repo.createAllocationRun({
        examCycleCode: input.examCycleCode,
        algorithmVersion: result.algorithmVersion,
        deterministicSeed: seed,
        inputSnapshotHash: result.inputSnapshotHash,
        totalRequested: result.totalEligible,
      });

      await repo.enqueueOutboxEvent(
        createDomainEvent({
          eventType: EVENT_TYPES.ALLOCATION_REQUESTED,
          aggregateId: run.id,
          correlationId,
          producer: 'exam-operations-service',
          payload: {
            runId: run.id,
            examCycleCode: input.examCycleCode,
            deterministicSeed: seed,
            inputSnapshotHash: result.inputSnapshotHash,
          },
        })
      );

      await repo.updateAllocationRun(run.id, {
        status: 'RUNNING',
        startedAt: new Date(),
      });

      try {
        const slotMap = new Map(
          centreShifts.map((s) => [`${s.centreId}:${s.shiftId}`, s])
        );

        const createdAllocations: SeatAllocationRecord[] = [];
        for (const decision of result.decisions) {
          const slot =
            decision.centreId && decision.shiftId
              ? slotMap.get(`${decision.centreId}:${decision.shiftId}`)
              : undefined;

          const existingActive = await repo.findActiveAllocationByCandidate(
            decision.candidateId,
            input.examCycleCode
          );
          if (existingActive && decision.status === 'ALLOCATED') {
            createdAllocations.push(existingActive);
            continue;
          }

          const allocation = await repo.createSeatAllocation({
            examCycleCode: input.examCycleCode,
            runId: run.id,
            applicationId: decision.applicationId,
            candidateId: decision.candidateId,
            centreId: decision.centreId,
            centreCode: decision.centreCode,
            centreName: slot?.centreName ?? null,
            centreAddress: slot?.centreAddress ?? null,
            districtCode: decision.districtCode,
            shiftId: decision.shiftId,
            shiftCode: decision.shiftCode,
            shiftLabel: slot?.shiftLabel ?? null,
            examDate: slot?.examDateIso ?? null,
            reportingTime: slot ? '08:00 AM' : null,
            examTime: slot ? `${slot.startTime} – ${slot.endTime}` : null,
            roomCode: decision.roomCode,
            seatNumber: decision.seatNumber,
            assignedGroundFloor: decision.assignedGroundFloor,
            assignedScribeRoom: decision.assignedScribeRoom,
            preferenceRankUsed: decision.preferenceRankUsed,
            status: decision.status,
            failureReason: decision.failureReason,
            reallocationReason: null,
          });
          createdAllocations.push(allocation);
        }

        await repo.updateCentreCapacities(
          result.remainingCapacities.map((c) => ({
            centreId: c.centreId,
            shiftId: c.shiftId,
            allocatedSeats: c.allocatedSeats,
            allocatedAccessibleSeats: c.allocatedAccessibleSeats,
            allocatedScribeSeats: c.allocatedScribeSeats,
          }))
        );

        const completedRun = await repo.updateAllocationRun(run.id, {
          status: 'COMPLETED',
          totalAllocated: result.totalAllocated,
          totalWaitlisted: result.totalWaitlisted,
          totalUnallocated: result.totalUnallocated,
          completedAt: new Date(),
        });

        await repo.enqueueOutboxEvent(
          createDomainEvent({
            eventType: EVENT_TYPES.ALLOCATION_COMPLETED,
            aggregateId: run.id,
            correlationId,
            producer: 'exam-operations-service',
            payload: {
              runId: run.id,
              examCycleCode: input.examCycleCode,
              algorithmVersion: result.algorithmVersion,
              inputSnapshotHash: result.inputSnapshotHash,
              totalAllocated: result.totalAllocated,
              totalWaitlisted: result.totalWaitlisted,
              totalUnallocated: result.totalUnallocated,
            },
          })
        );

        let batchJob: AdmitCardBatchJobRecord | null = null;
        if (input.triggerBulkAdmitCards) {
          const allocated = createdAllocations.filter((a) => a.status === 'ALLOCATED');
          batchJob = await repo.createBatchJob({
            examCycleCode: input.examCycleCode,
            allocationRunId: run.id,
            batchSize: input.admitCardBatchSize ?? 500,
            totalQueued: allocated.length,
          });

          for (const alloc of allocated) {
            await repo.enqueueAdmitCardJobItem({
              batchJobId: batchJob.id,
              allocationId: alloc.id,
              candidateId: alloc.candidateId,
              cardVersion: 1,
              priority: 'NORMAL',
            });
          }

          await repo.enqueueOutboxEvent(
            createDomainEvent({
              eventType: EVENT_TYPES.ADMIT_CARD_GENERATION_REQUESTED,
              aggregateId: batchJob.id,
              correlationId,
              producer: 'exam-operations-service',
              payload: {
                batchJobId: batchJob.id,
                allocationRunId: run.id,
                examCycleCode: input.examCycleCode,
                totalQueued: allocated.length,
              },
            })
          );
        }

        return {
          run: completedRun,
          idempotentReuse: false,
          batchJob,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await repo.updateAllocationRun(run.id, {
          status: 'FAILED',
          errorMessage: message,
          completedAt: new Date(),
        });
        await repo.enqueueOutboxEvent(
          createDomainEvent({
            eventType: EVENT_TYPES.ALLOCATION_FAILED,
            aggregateId: run.id,
            correlationId,
            producer: 'exam-operations-service',
            payload: {
              runId: run.id,
              examCycleCode: input.examCycleCode,
              errorMessage: message,
            },
          })
        );
        throw err;
      }
    });
  }

  async getAllocationRunStatus(runId: string): Promise<AllocationRunRecord> {
    const run = await this.repository.getAllocationRunById(runId);
    if (!run) {
      throw new NotFoundError(`Allocation run not found: ${runId}`);
    }
    return run;
  }

  async getCandidateAllocation(candidateId: string): Promise<SeatAllocationRecord> {
    const allocation = await this.repository.findActiveAllocationByCandidate(candidateId);
    if (!allocation) {
      throw new NotFoundError(`No allocation found for candidate: ${candidateId}`);
    }
    return allocation;
  }

  async listCentreCapacities(params: {
    examCycleCode?: string;
    districtCode?: string;
    shiftCode?: string;
    page: number;
    pageSize: number;
  }) {
    const all = await this.repository.listCentreShifts({
      examCycleCode: params.examCycleCode,
      districtCode: params.districtCode,
      shiftCode: params.shiftCode,
    });
    const start = (params.page - 1) * params.pageSize;
    return {
      items: all.slice(start, start + params.pageSize),
      total: all.length,
    };
  }

  async getSummary(examCycleCode?: string): Promise<ExamOpsSummary> {
    return this.repository.getSummary(examCycleCode);
  }

  /**
   * Generates a single admit card PDF idempotently, stores binary in private MinIO,
   * and writes metadata + checksum to PostgreSQL.
   */
  async generateAdmitCardForJob(
    job: AdmitCardJobItemRecord,
    correlationId: string,
    changeReason?: string
  ): Promise<{ card: AdmitCardRecord; skippedDuplicate: boolean }> {
    // Idempotency check: if this allocation + cardVersion is already GENERATED, skip!
    const existing = await this.repository.findAdmitCardByAllocationAndVersion(
      job.allocationId,
      job.cardVersion
    );
    if (existing && existing.status === 'GENERATED') {
      await this.repository.updateJobItemStatus(job.id, 'GENERATED');
      return { card: existing, skippedDuplicate: true };
    }

    const allocation = await this.repository.findAllocationById(job.allocationId);
    if (!allocation || allocation.status !== 'ALLOCATED') {
      throw new BadRequestError(`Allocation ${job.allocationId} is not active`);
    }

    const req = await this.repository.getCandidateRequirementByCandidate(
      allocation.examCycleCode,
      allocation.candidateId
    );
    if (!req) {
      throw new NotFoundError(
        `Candidate requirement record missing for ${allocation.candidateId}`
      );
    }

    await this.repository.updateJobItemStatus(job.id, 'GENERATING', {
      attempts: job.attempts + 1,
    });

    try {
      const admitCardNumber = `AC-${allocation.examCycleCode}-${allocation.candidateId
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase()}`;
      const rollNumber = `RL-${allocation.examCycleCode}-${(allocation.seatNumber ?? '000').replace(/[^a-zA-Z0-9]/g, '')}-${allocation.candidateId
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(-4)
        .toUpperCase()}`;
      const provisionalId = existing?.id ?? crypto.randomUUID();
      const qrToken = createQrVerificationToken({
        admitCardId: provisionalId,
        cardVersion: job.cardVersion,
      });

      const pdf = await generateAdmitCardPdf({
        admitCardNumber,
        rollNumber,
        cardVersion: job.cardVersion,
        candidateName: req.candidateName,
        registrationNo: req.registrationNo,
        applicationNo: req.applicationNo,
        examCycleCode: allocation.examCycleCode,
        examDate: allocation.examDate ?? 'TBD',
        shiftLabel: allocation.shiftLabel ?? 'TBD',
        reportingTime: allocation.reportingTime ?? '08:00 AM',
        examTime: allocation.examTime ?? '09:00 – 11:00',
        centreName: allocation.centreName ?? 'Assigned Centre',
        centreCode: allocation.centreCode ?? 'CTR',
        centreAddress: allocation.centreAddress ?? 'See official instructions',
        roomCode: allocation.roomCode ?? 'RM-01',
        seatNumber: allocation.seatNumber ?? 'S01',
        requiresGroundFloor: allocation.assignedGroundFloor,
        requiresScribe: allocation.assignedScribeRoom,
        photoVersion: req.photoVersion,
        qrToken,
      });

      const objectKey = `admit-cards/${allocation.examCycleCode}/${allocation.candidateId}/v${job.cardVersion}-${admitCardNumber}.pdf`;
      await this.uploader.putPdf({
        bucket: STORAGE_BUCKETS.ADMIT_CARDS,
        objectKey,
        buffer: pdf.buffer,
        contentType: 'application/pdf',
      });

      const card = await this.repository.createOrActivateAdmitCard({
        allocationId: allocation.id,
        candidateId: allocation.candidateId,
        admitCardNumber,
        rollNumber,
        version: job.cardVersion,
        qrToken,
        photoVersion: req.photoVersion,
        storageBucket: STORAGE_BUCKETS.ADMIT_CARDS,
        storageObjectKey: objectKey,
        checksumSha256: pdf.checksumSha256,
        changeReason,
      });

      await this.repository.updateJobItemStatus(job.id, 'GENERATED', {
        attempts: job.attempts + 1,
        lastError: null,
      });

      await this.repository.enqueueOutboxEvent(
        createDomainEvent({
          eventType:
            job.cardVersion > 1
              ? EVENT_TYPES.ADMIT_CARD_REISSUED
              : EVENT_TYPES.ADMIT_CARD_GENERATED,
          aggregateId: card.id,
          correlationId,
          producer: 'allocation-worker',
          payload: {
            admitCardId: card.id,
            allocationId: allocation.id,
            candidateId: allocation.candidateId,
            admitCardNumber: card.admitCardNumber,
            cardVersion: card.currentVersion,
            photoVersion: card.photoVersion,
            checksumSha256: pdf.checksumSha256,
          },
        })
      );

      return { card, skippedDuplicate: false };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      await this.repository.updateJobItemStatus(job.id, 'FAILED', {
        attempts: job.attempts + 1,
        lastError: errorMsg,
      });
      await this.repository.enqueueOutboxEvent(
        createDomainEvent({
          eventType: EVENT_TYPES.ADMIT_CARD_GENERATION_FAILED,
          aggregateId: job.allocationId,
          correlationId,
          producer: 'allocation-worker',
          payload: {
            jobId: job.id,
            allocationId: job.allocationId,
            candidateId: job.candidateId,
            cardVersion: job.cardVersion,
            attempt: job.attempts + 1,
            errorMessage: errorMsg,
          },
        })
      );
      throw err;
    }
  }

  /**
   * Individual high-priority reissue:
   * - Updates photo version if provided
   * - Increments card revision
   * - Marks previous card as REPLACED (invalidating its old QR token immediately)
   * - Enqueues job with HIGH_PRIORITY_REISSUE so it preempts bulk generation
   */
  async reissueAdmitCard(
    input: {
      candidateId: string;
      reason: string;
      newPhotoVersion?: number;
      newPhotoObjectKey?: string;
    },
    correlationId: string
  ): Promise<{
    previousCardVersion: number | null;
    newCardVersion: number;
    job: AdmitCardJobItemRecord;
    card: AdmitCardRecord;
  }> {
    const allocation = await this.repository.findActiveAllocationByCandidate(input.candidateId);
    if (!allocation || allocation.status !== 'ALLOCATED') {
      throw new NotFoundError(
        `No active seat allocation found for candidate ${input.candidateId}`
      );
    }

    if (input.newPhotoVersion !== undefined) {
      await this.repository.updateCandidatePhotoVersion(
        allocation.examCycleCode,
        input.candidateId,
        input.newPhotoVersion,
        input.newPhotoObjectKey
      );
    }

    const previous = await this.repository.findActiveAdmitCardByCandidate(input.candidateId);
    const nextVersion = previous ? previous.currentVersion + 1 : 1;

    // Immediately invalidate previous card so old QR fails verification without waiting
    if (previous) {
      await this.repository.markAdmitCardStatus(previous.id, 'REPLACED');
    }

    const job = await this.repository.enqueueAdmitCardJobItem({
      batchJobId: null,
      allocationId: allocation.id,
      candidateId: input.candidateId,
      cardVersion: nextVersion,
      priority: 'HIGH_PRIORITY_REISSUE',
    });

    const { card } = await this.generateAdmitCardForJob(job, correlationId, input.reason);

    return {
      previousCardVersion: previous?.currentVersion ?? null,
      newCardVersion: nextVersion,
      job,
      card,
    };
  }

  /**
   * Public QR verification endpoint — strictly returns safe, non-sensitive data.
   * NEVER exposes photos, email, phone numbers, or internal storage paths.
   */
  async verifyQrToken(token: string) {
    const match = await this.repository.findAdmitCardByQrToken(token);
    if (!match) {
      return {
        valid: false,
        status: 'INVALID_OR_NOT_FOUND',
        message: 'QR token was not recognized or has been revoked.',
      };
    }

    const isRevisionCurrent =
      match.revision.version === match.card.currentVersion &&
      match.card.status === 'GENERATED' &&
      match.revision.status === 'GENERATED';

    if (!isRevisionCurrent) {
      return {
        valid: false,
        status: match.card.status === 'REPLACED' ? 'REPLACED' : match.revision.status,
        admitCardNumber: match.card.admitCardNumber,
        cardRevision: match.revision.version,
        message: 'This admit card revision has been replaced or invalidated. Present the latest card.',
      };
    }

    return {
      valid: true,
      status: 'VALID',
      candidateNameMasked: maskCandidateName(match.candidateName),
      admitCardNumber: match.card.admitCardNumber,
      examDate: match.allocation.examDate,
      shift: match.allocation.shiftLabel,
      centreName: match.allocation.centreName,
      cardRevision: match.card.currentVersion,
    };
  }

  async getCandidateAdmitCardStatus(candidateId: string) {
    const cards = await this.repository.findAdmitCardsByCandidate(candidateId);
    const active = cards.find((c) => c.status === 'GENERATED') ?? null;
    const allocation = await this.repository.findActiveAllocationByCandidate(candidateId);

    return {
      candidateId,
      allocationStatus: allocation?.status ?? 'PENDING',
      allocation: allocation
        ? {
            id: allocation.id,
            examCycleCode: allocation.examCycleCode,
            districtCode: allocation.districtCode,
            centreName: allocation.centreName,
            centreCode: allocation.centreCode,
            centreAddress: allocation.centreAddress,
            examDate: allocation.examDate,
            shiftLabel: allocation.shiftLabel,
            reportingTime: allocation.reportingTime,
            examTime: allocation.examTime,
            roomCode: allocation.roomCode,
            seatNumber: allocation.seatNumber,
            assignedGroundFloor: allocation.assignedGroundFloor,
            assignedScribeRoom: allocation.assignedScribeRoom,
          }
        : null,
      admitCard: active
        ? {
            id: active.id,
            admitCardNumber: active.admitCardNumber,
            rollNumber: active.rollNumber,
            status: active.status,
            currentVersion: active.currentVersion,
            photoVersion: active.photoVersion,
            qrToken: active.qrToken,
            generatedAt: active.generatedAt,
          }
        : null,
      historyCount: cards.length,
    };
  }

  async authorizeAndGetDownloadUrl(params: {
    admitCardId: string;
    principal: AuthPrincipal;
  }): Promise<{ downloadUrl: string; expiresInSeconds: number; admitCardNumber: string; cardVersion: number }> {
    const card = await this.repository.findAdmitCardById(params.admitCardId);
    if (!card) {
      throw new NotFoundError('Admit card not found');
    }

    // Strict ownership enforcement: candidates may ONLY download their own admit card
    if (
      params.principal.role === 'CANDIDATE' &&
      params.principal.userId !== card.candidateId
    ) {
      throw new ForbiddenError('You are not authorized to download another candidate’s admit card');
    }

    if (card.status !== 'GENERATED') {
      throw new ConflictError(
        `Admit card is not valid for download (current status: ${card.status})`
      );
    }

    const latestRev = card.revisions.find((r) => r.version === card.currentVersion);
    if (!latestRev) {
      throw new NotFoundError('Admit card PDF artifact metadata is missing');
    }

    const expiresInSeconds = 300;
    const downloadUrl = await this.uploader.getPresignedDownloadUrl({
      bucket: latestRev.storageBucket,
      objectKey: latestRev.storageObjectKey,
      expiresInSeconds,
    });

    return {
      downloadUrl,
      expiresInSeconds,
      admitCardNumber: card.admitCardNumber,
      cardVersion: card.currentVersion,
    };
  }
}
