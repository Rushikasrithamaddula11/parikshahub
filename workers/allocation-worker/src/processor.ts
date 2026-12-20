import {
  EVENT_TYPES,
  createDomainEvent,
  generateAdmitCardPdf,
  createQrVerificationToken,
  STORAGE_BUCKETS,
  type DomainEvent,
  type Logger,
} from '@parikshahub/shared';

export interface WorkerAdmitCardJob {
  id: string;
  batchJobId: string | null;
  allocationId: string;
  candidateId: string;
  candidateName: string;
  registrationNo: string;
  applicationNo: string;
  examCycleCode: string;
  examDate: string;
  shiftLabel: string;
  reportingTime: string;
  examTime: string;
  centreName: string;
  centreCode: string;
  centreAddress: string;
  roomCode: string;
  seatNumber: string;
  requiresGroundFloor: boolean;
  requiresScribe: boolean;
  photoVersion: number;
  cardVersion: number;
  priority: 'NORMAL' | 'HIGH_PRIORITY_REISSUE';
  status: 'PENDING' | 'GENERATING' | 'GENERATED' | 'FAILED';
  attempts: number;
  lastError: string | null;
}

export interface GeneratedCardArtifact {
  allocationId: string;
  candidateId: string;
  cardVersion: number;
  photoVersion: number;
  admitCardNumber: string;
  qrToken: string;
  storageBucket: string;
  storageObjectKey: string;
  checksumSha256: string;
  sizeBytes: number;
  generatedAt: string;
}

export interface WorkerExecutionOptions {
  jobs: WorkerAdmitCardJob[];
  batchSize: number;
  maxRetries: number;
  logger: Logger;
  existingGeneratedKeys?: Set<string>;
  stopAfterProcessed?: number; // Simulates crash/kill halfway through bulk processing
  shouldFailAttempt?: (job: WorkerAdmitCardJob, attempt: number) => boolean;
  onArtifactStored: (artifact: GeneratedCardArtifact, buffer: Buffer) => Promise<void>;
  onCheckpoint?: (lastCandidateId: string, processedSoFar: number) => Promise<void>;
  onEvent?: (event: DomainEvent) => Promise<void>;
}

export interface WorkerExecutionResult {
  processed: number;
  skippedDuplicates: number;
  failed: number;
  interrupted: boolean;
  processedOrder: string[];
  lastCheckpointCandidateId: string | null;
}

/**
 * Sorts jobs so HIGH_PRIORITY_REISSUE always runs before NORMAL bulk jobs,
 * preserving deterministic FIFO order within each priority lane.
 */
export function prioritizeAdmitCardJobs(jobs: WorkerAdmitCardJob[]): WorkerAdmitCardJob[] {
  return [...jobs].sort((a, b) => {
    if (a.priority !== b.priority) {
      return a.priority === 'HIGH_PRIORITY_REISSUE' ? -1 : 1;
    }
    return a.candidateId.localeCompare(b.candidateId);
  });
}

/**
 * Chunk-based, idempotent, crash-recoverable admit card worker processor.
 */
export async function processAdmitCardBatch(
  options: WorkerExecutionOptions
): Promise<WorkerExecutionResult> {
  const generatedKeys = options.existingGeneratedKeys ?? new Set<string>();
  const ordered = prioritizeAdmitCardJobs(options.jobs);

  let processed = 0;
  let skippedDuplicates = 0;
  let failed = 0;
  let interrupted = false;
  let lastCheckpointCandidateId: string | null = null;
  const processedOrder: string[] = [];

  for (let offset = 0; offset < ordered.length; offset += options.batchSize) {
    const chunk = ordered.slice(offset, offset + options.batchSize);

    for (const job of chunk) {
      if (
        options.stopAfterProcessed !== undefined &&
        processed >= options.stopAfterProcessed
      ) {
        interrupted = true;
        options.logger.warn('Worker interrupted — checkpoint saved for safe restart', {
          processed,
          lastCheckpointCandidateId,
        });
        return {
          processed,
          skippedDuplicates,
          failed,
          interrupted,
          processedOrder,
          lastCheckpointCandidateId,
        };
      }

      const key = `${job.allocationId}:v${job.cardVersion}`;
      if (generatedKeys.has(key) || job.status === 'GENERATED') {
        skippedDuplicates += 1;
        processedOrder.push(job.candidateId);
        continue;
      }

      let success = false;
      while (job.attempts < options.maxRetries && !success) {
        job.attempts += 1;
        job.status = 'GENERATING';

        try {
          if (options.shouldFailAttempt?.(job, job.attempts)) {
            throw new Error(`Transient PDF rendering error on attempt ${job.attempts}`);
          }

          const admitCardNumber = `AC-${job.examCycleCode}-${job.candidateId.slice(0, 6).toUpperCase()}-V${job.cardVersion}`;
          const rollNumber = `RL-${job.examCycleCode}-${job.seatNumber.replace(/[^a-zA-Z0-9]/g, '')}`;
          const qrToken = createQrVerificationToken({
            admitCardId: `${job.allocationId}-v${job.cardVersion}`,
            cardVersion: job.cardVersion,
          });

          const pdf = await generateAdmitCardPdf({
            admitCardNumber,
            rollNumber,
            cardVersion: job.cardVersion,
            candidateName: job.candidateName,
            registrationNo: job.registrationNo,
            applicationNo: job.applicationNo,
            examCycleCode: job.examCycleCode,
            examDate: job.examDate,
            shiftLabel: job.shiftLabel,
            reportingTime: job.reportingTime,
            examTime: job.examTime,
            centreName: job.centreName,
            centreCode: job.centreCode,
            centreAddress: job.centreAddress,
            roomCode: job.roomCode,
            seatNumber: job.seatNumber,
            requiresGroundFloor: job.requiresGroundFloor,
            requiresScribe: job.requiresScribe,
            photoVersion: job.photoVersion,
            qrToken,
          });

          const storageObjectKey = `admit-cards/${job.examCycleCode}/${job.candidateId}/v${job.cardVersion}.pdf`;
          const artifact: GeneratedCardArtifact = {
            allocationId: job.allocationId,
            candidateId: job.candidateId,
            cardVersion: job.cardVersion,
            photoVersion: job.photoVersion,
            admitCardNumber,
            qrToken,
            storageBucket: STORAGE_BUCKETS.ADMIT_CARDS,
            storageObjectKey,
            checksumSha256: pdf.checksumSha256,
            sizeBytes: pdf.sizeBytes,
            generatedAt: new Date().toISOString(),
          };

          await options.onArtifactStored(artifact, pdf.buffer);
          generatedKeys.add(key);
          job.status = 'GENERATED';
          job.lastError = null;
          processed += 1;
          processedOrder.push(job.candidateId);
          lastCheckpointCandidateId = job.candidateId;
          success = true;

          await options.onEvent?.(
            createDomainEvent({
              eventType:
                job.cardVersion > 1
                  ? EVENT_TYPES.ADMIT_CARD_REISSUED
                  : EVENT_TYPES.ADMIT_CARD_GENERATED,
              aggregateId: job.allocationId,
              producer: 'allocation-worker',
              payload: {
                candidateId: job.candidateId,
                allocationId: job.allocationId,
                cardVersion: job.cardVersion,
                photoVersion: job.photoVersion,
                checksumSha256: pdf.checksumSha256,
              },
            })
          );
        } catch (err) {
          job.lastError = err instanceof Error ? err.message : String(err);
          job.status = 'FAILED';
          if (job.attempts >= options.maxRetries) {
            failed += 1;
            await options.onEvent?.(
              createDomainEvent({
                eventType: EVENT_TYPES.ADMIT_CARD_GENERATION_FAILED,
                aggregateId: job.allocationId,
                producer: 'allocation-worker',
                payload: {
                  candidateId: job.candidateId,
                  allocationId: job.allocationId,
                  cardVersion: job.cardVersion,
                  attempts: job.attempts,
                  errorMessage: job.lastError,
                },
              })
            );
          }
        }
      }
    }

    if (lastCheckpointCandidateId && options.onCheckpoint) {
      await options.onCheckpoint(lastCheckpointCandidateId, processed);
    }
  }

  return {
    processed,
    skippedDuplicates,
    failed,
    interrupted,
    processedOrder,
    lastCheckpointCandidateId,
  };
}
