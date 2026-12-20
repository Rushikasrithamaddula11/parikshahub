import {
  BadRequestError,
  ConflictError,
  EVENT_TYPES,
  NotFoundError,
  STORAGE_BUCKETS,
  createDomainEvent,
  evaluateAnswerSheetExact,
  generateUniqueObjectKey,
  validateUploadMetadata,
} from '@parikshahub/shared';
import type {
  AnswerKeyRecord,
  AnswerKeyVersionRecord,
  EvaluationPhase4Repository,
  ManualReviewCaseRecord,
  ScanBatchRecord,
  ScoringJobRecord,
  SheetScoreRecord,
} from '../repositories/evaluation.repository';

function normalizeNumericResponses(
  input?: Record<string, string | null>
): Record<number, string | null> {
  const out: Record<number, string | null> = {};
  if (!input) return out;
  for (const [k, v] of Object.entries(input)) {
    const qNo = Number.parseInt(k, 10);
    if (Number.isInteger(qNo) && qNo > 0) {
      out[qNo] = v === null || v === undefined || v.trim() === '' ? null : v.trim().toUpperCase();
    }
  }
  return out;
}

export class EvaluationPhase4Service {
  constructor(private readonly repository: EvaluationPhase4Repository) {}

  // ==================== SCANNING HUB INGESTION ====================

  async createScanBatch(input: {
    externalBatchId: string;
    sourceAgency: string;
    totalFiles: number;
    batchChecksum: string;
    totalChunks: number;
  }): Promise<{ batch: ScanBatchRecord; duplicate: boolean }> {
    const existing = await this.repository.findBatchByExternalIdOrChecksum(
      input.externalBatchId,
      input.batchChecksum
    );
    if (existing) {
      await this.repository.incrementDuplicateBatchCount();
      return { batch: existing, duplicate: true };
    }

    const expectedChunkNumbers = Array.from({ length: input.totalChunks }, (_, i) => i + 1);
    const batch = await this.repository.createScanBatch({
      externalBatchId: input.externalBatchId,
      sourceAgency: input.sourceAgency,
      totalFiles: input.totalFiles,
      batchChecksum: input.batchChecksum,
      expectedChunkNumbers,
    });
    return { batch, duplicate: false };
  }

  async uploadScanChunk(
    input: {
      batchId: string;
      chunkNumber: number;
      chunkChecksum: string;
      mimeType: string;
      sizeBytes: number;
      files: Array<{
        candidateId: string;
        applicationId: string;
        examShiftId: string;
        examPaperId: string;
        fileChecksum: string;
        extractedResponses?: Record<string, string | null>;
        ocrConfidence?: number;
      }>;
    },
    correlationId: string
  ) {
    return this.repository.withTransaction(async (repo) => {
      const batch = await repo.findBatchById(input.batchId);
      if (!batch) {
        throw new NotFoundError(`Scan batch not found: ${input.batchId}`);
      }
      if (!batch.expectedChunkNumbers.includes(input.chunkNumber)) {
        throw new BadRequestError(`Chunk number ${input.chunkNumber} is outside expected batch range`);
      }

      const { extension } = validateUploadMetadata({
        bucket: STORAGE_BUCKETS.ANSWER_SHEETS,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
      });

      const storageKey = generateUniqueObjectKey({
        ownerId: batch.id,
        category: `scan-chunk-${input.chunkNumber}`,
        extension,
      });

      const { chunk, duplicate } = await repo.upsertChunk({
        scanBatchId: batch.id,
        chunkNumber: input.chunkNumber,
        chunkChecksum: input.chunkChecksum,
        storageKey,
        sizeBytes: input.sizeBytes,
      });

      let acceptedFiles = 0;
      let duplicateFiles = 0;

      if (!duplicate) {
        for (const file of input.files) {
          const existingSheet = await repo.findAnswerSheetByChecksum(file.fileChecksum);
          if (existingSheet) {
            duplicateFiles += 1;
            continue;
          }

          const sheetKey = generateUniqueObjectKey({
            ownerId: file.candidateId,
            category: 'answer-sheet',
            extension,
          });
          const sheet = await repo.createAnswerSheet({
            candidateId: file.candidateId,
            applicationId: file.applicationId,
            examShiftId: file.examShiftId,
            examPaperId: file.examPaperId,
            scanBatchId: batch.id,
            storageKey: sheetKey,
            fileChecksum: file.fileChecksum,
            extractedResponses: normalizeNumericResponses(file.extractedResponses),
            ocrConfidence: file.ocrConfidence ?? null,
          });
          acceptedFiles += 1;

          await repo.enqueueOutboxEvent(
            createDomainEvent({
              eventType: EVENT_TYPES.ANSWER_SHEET_UPLOADED,
              aggregateId: sheet.id,
              correlationId,
              producer: 'evaluation-service',
              payload: {
                answerSheetId: sheet.id,
                scanBatchId: batch.id,
                candidateId: sheet.candidateId,
                storageKey: sheet.storageKey,
                fileChecksum: sheet.fileChecksum,
              },
            })
          );
        }

        const totalSheetsInBatch = (await repo.listSheetsByBatch(batch.id)).length;
        await repo.updateScanBatch(batch.id, {
          uploadedFiles: totalSheetsInBatch,
          status: 'UPLOADING',
        });
      }

      return {
        chunk,
        duplicateChunk: duplicate,
        acceptedFiles,
        duplicateFiles,
      };
    });
  }

  async getBatchStatus(batchId: string) {
    const batch = await this.repository.findBatchById(batchId);
    if (!batch) {
      throw new NotFoundError(`Scan batch not found: ${batchId}`);
    }
    const chunks = await this.repository.listChunksByBatch(batchId);
    const receivedChunks = chunks.map((c) => c.chunkNumber).sort((a, b) => a - b);
    const receivedSet = new Set(receivedChunks);
    const missingChunks = batch.expectedChunkNumbers.filter((n) => !receivedSet.has(n));

    return {
      batch,
      receivedChunks,
      missingChunks,
      readyToComplete: missingChunks.length === 0 && batch.uploadedFiles >= batch.totalFiles,
    };
  }

  async resumeBatch(batchId: string) {
    const status = await this.getBatchStatus(batchId);
    await this.repository.updateScanBatch(batchId, {
      status: status.missingChunks.length === 0 ? status.batch.status : 'UPLOADING',
    });
    return status;
  }

  async completeScanBatch(batchId: string, correlationId: string) {
    return this.repository.withTransaction(async (repo) => {
      const batch = await repo.findBatchById(batchId);
      if (!batch) {
        throw new NotFoundError(`Scan batch not found: ${batchId}`);
      }
      const chunks = await repo.listChunksByBatch(batchId);
      const receivedSet = new Set(chunks.map((c) => c.chunkNumber));
      const missingChunks = batch.expectedChunkNumbers.filter((n) => !receivedSet.has(n));

      if (missingChunks.length > 0) {
        throw new ConflictError(
          `Cannot complete batch: missing chunks [${missingChunks.join(', ')}]`,
          { missingChunks }
        );
      }

      if (batch.uploadedFiles < batch.totalFiles) {
        throw new ConflictError(
          `Cannot complete batch: expected ${batch.totalFiles} files but received ${batch.uploadedFiles}`
        );
      }

      const completed = await repo.updateScanBatch(batchId, {
        status: 'COMPLETED',
        completedAt: new Date(),
      });

      await repo.enqueueOutboxEvent(
        createDomainEvent({
          eventType: EVENT_TYPES.ANSWER_SHEET_RECEIVED,
          aggregateId: batchId,
          correlationId,
          producer: 'evaluation-service',
          payload: {
            scanBatchId: batchId,
            externalBatchId: batch.externalBatchId,
            totalFiles: batch.totalFiles,
          },
        })
      );

      return completed;
    });
  }

  // ==================== MANUAL REVIEW WORKFLOW ====================

  listPendingReviews() {
    return this.repository.listPendingReviews();
  }

  async getReviewCase(id: string): Promise<ManualReviewCaseRecord> {
    const found = await this.repository.findReviewCaseById(id);
    if (!found) {
      throw new NotFoundError(`Review case not found: ${id}`);
    }
    return found;
  }

  async decideReviewCase(params: {
    reviewCaseId: string;
    reviewerId: string;
    action: 'APPROVE' | 'REJECT';
    reason: string;
  }) {
    const existing = await this.getReviewCase(params.reviewCaseId);
    const nextStatus = params.action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const resolved = await this.repository.resolveReviewCase({
      reviewCaseId: existing.id,
      reviewerId: params.reviewerId,
      action: params.action,
      reason: params.reason,
      status: nextStatus,
    });
    await this.repository.updateAnswerSheet(existing.answerSheetId, {
      reviewStatus: nextStatus,
      processingStatus: params.action === 'APPROVE' ? 'PROCESSED' : 'FAILED',
    });
    return resolved;
  }

  async correctReviewCase(
    params: {
      reviewCaseId: string;
      reviewerId: string;
      reason: string;
      correctedResponses: Record<string, string | null>;
      activeKeyVersionId?: string;
    },
    correlationId: string
  ) {
    return this.repository.withTransaction(async (repo) => {
      const existing = await repo.findReviewCaseById(params.reviewCaseId);
      if (!existing) {
        throw new NotFoundError(`Review case not found: ${params.reviewCaseId}`);
      }
      const normalized = normalizeNumericResponses(params.correctedResponses);
      const resolved = await repo.resolveReviewCase({
        reviewCaseId: existing.id,
        reviewerId: params.reviewerId,
        action: 'CORRECT',
        reason: params.reason,
        status: 'CORRECTED',
        correctedResponses: normalized,
      });

      const sheet = await repo.updateAnswerSheet(existing.answerSheetId, {
        reviewStatus: 'CORRECTED',
        processingStatus: 'PROCESSED',
        extractedResponses: normalized,
        processedAt: new Date(),
      });

      await repo.enqueueOutboxEvent(
        createDomainEvent({
          eventType: EVENT_TYPES.SCORING_REQUESTED,
          aggregateId: sheet.id,
          correlationId,
          producer: 'evaluation-service',
          payload: {
            answerSheetId: sheet.id,
            candidateId: sheet.candidateId,
            reason: 'MANUAL_CORRECTION_APPROVED',
            reviewerId: params.reviewerId,
          },
        })
      );

      let recalculatedScore: SheetScoreRecord | null = null;
      if (params.activeKeyVersionId) {
        const keyVer = await repo.findAnswerKeyVersionById(params.activeKeyVersionId);
        if (keyVer) {
          const evalResult = evaluateAnswerSheetExact({
            rules: keyVer.rules,
            responses: normalized,
          });
          const job = await repo.createScoringJob({
            examCycleCode: 'RECALC',
            jobType: 'MANUAL_CORRECTION',
            answerKeyVersionId: keyVer.id,
            totalSheets: 1,
          });
          recalculatedScore = await repo.saveSheetScore({
            scoringJobId: job.id,
            answerKeyVersionId: keyVer.id,
            answerSheetId: sheet.id,
            candidateId: sheet.candidateId,
            evaluation: evalResult,
          });
          await repo.updateScoringJob(job.id, {
            status: 'COMPLETED',
            processedSheets: 1,
            completedAt: new Date(),
          });
        }
      }

      return { reviewCase: resolved, recalculatedScore };
    });
  }

  // ==================== ANSWER KEY VERSIONING & SCORING ====================

  listAnswerKeys(): Promise<AnswerKeyRecord[]> {
    return this.repository.listAnswerKeys();
  }

  createAnswerKey(input: {
    paperId: string;
    examCycleCode: string;
    createdBy: string;
    changeReason?: string;
    rules: AnswerKeyVersionRecord['rules'];
  }) {
    return this.repository.createAnswerKey(input);
  }

  publishAnswerKeyVersion(input: {
    answerKeyId: string;
    versionId: string;
    stage: 'PROVISIONAL' | 'REVISED' | 'FINAL';
    publishedBy: string;
  }) {
    return this.repository.publishAnswerKeyVersion(input);
  }

  async reviseAnswerKeyAndRecalculate(
    input: {
      answerKeyId: string;
      createdBy: string;
      changeReason: string;
      rules: AnswerKeyVersionRecord['rules'];
      publishImmediately: boolean;
      recalculateAffectedSheets: boolean;
    },
    correlationId: string
  ): Promise<{
    newVersion: AnswerKeyVersionRecord;
    recalculationJob: ScoringJobRecord | null;
    recalculatedCount: number;
  }> {
    return this.repository.withTransaction(async (repo) => {
      const key = await repo.findAnswerKeyById(input.answerKeyId);
      if (!key) {
        throw new NotFoundError(`Answer key not found: ${input.answerKeyId}`);
      }

      const newVersion = await repo.createAnswerKeyRevision({
        answerKeyId: key.id,
        createdBy: input.createdBy,
        changeReason: input.changeReason,
        rules: input.rules,
        publishImmediately: input.publishImmediately,
      });

      await repo.enqueueOutboxEvent(
        createDomainEvent({
          eventType: EVENT_TYPES.ANSWER_KEY_REVISED,
          aggregateId: key.id,
          correlationId,
          producer: 'evaluation-service',
          payload: {
            answerKeyId: key.id,
            answerKeyVersionId: newVersion.id,
            versionNumber: newVersion.versionNumber,
            changeReason: input.changeReason,
          },
        })
      );

      let recalculationJob: ScoringJobRecord | null = null;
      let recalculatedCount = 0;

      if (input.recalculateAffectedSheets) {
        const sheets = await repo.listAnswerSheetsByPaper(key.paperId);
        const eligible = sheets.filter((s) => s.processingStatus === 'PROCESSED');

        recalculationJob = await repo.createScoringJob({
          examCycleCode: key.examCycleCode,
          jobType: 'RECALCULATION',
          answerKeyVersionId: newVersion.id,
          totalSheets: eligible.length,
        });

        await repo.enqueueOutboxEvent(
          createDomainEvent({
            eventType: EVENT_TYPES.RESULT_RECALCULATION_REQUESTED,
            aggregateId: recalculationJob.id,
            correlationId,
            producer: 'evaluation-service',
            payload: {
              scoringJobId: recalculationJob.id,
              answerKeyVersionId: newVersion.id,
              totalSheets: eligible.length,
            },
          })
        );

        await repo.updateScoringJob(recalculationJob.id, {
          status: 'RUNNING',
          startedAt: new Date(),
        });

        for (const sheet of eligible) {
          const already = await repo.findScoreBySheetAndKeyVersion(sheet.id, newVersion.id);
          if (already) continue;

          const result = evaluateAnswerSheetExact({
            rules: newVersion.rules,
            responses: sheet.extractedResponses,
          });
          await repo.saveSheetScore({
            scoringJobId: recalculationJob.id,
            answerKeyVersionId: newVersion.id,
            answerSheetId: sheet.id,
            candidateId: sheet.candidateId,
            evaluation: result,
          });
          recalculatedCount += 1;
        }

        recalculationJob = await repo.updateScoringJob(recalculationJob.id, {
          status: 'COMPLETED',
          processedSheets: recalculatedCount,
          completedAt: new Date(),
        });
      }

      return { newVersion, recalculationJob, recalculatedCount };
    });
  }

  async runScoringJob(
    input: {
      examCycleCode: string;
      examPaperId: string;
      answerKeyVersionId: string;
    },
    correlationId: string
  ) {
    return this.repository.withTransaction(async (repo) => {
      const keyVer = await repo.findAnswerKeyVersionById(input.answerKeyVersionId);
      if (!keyVer) {
        throw new NotFoundError(`Answer key version not found: ${input.answerKeyVersionId}`);
      }

      const sheets = (await repo.listAnswerSheetsByPaper(input.examPaperId)).filter(
        (s) => s.processingStatus === 'PROCESSED'
      );

      const job = await repo.createScoringJob({
        examCycleCode: input.examCycleCode,
        jobType: 'INITIAL_SCORING',
        answerKeyVersionId: keyVer.id,
        totalSheets: sheets.length,
      });

      await repo.updateScoringJob(job.id, { status: 'RUNNING', startedAt: new Date() });

      let scoredCount = 0;
      let skippedDuplicates = 0;
      for (const sheet of sheets) {
        const existing = await repo.findScoreBySheetAndKeyVersion(sheet.id, keyVer.id);
        if (existing) {
          skippedDuplicates += 1;
          continue;
        }

        const evalResult = evaluateAnswerSheetExact({
          rules: keyVer.rules,
          responses: sheet.extractedResponses,
        });
        await repo.saveSheetScore({
          scoringJobId: job.id,
          answerKeyVersionId: keyVer.id,
          answerSheetId: sheet.id,
          candidateId: sheet.candidateId,
          evaluation: evalResult,
        });
        scoredCount += 1;

        await repo.enqueueOutboxEvent(
          createDomainEvent({
            eventType: EVENT_TYPES.SHEET_SCORED,
            aggregateId: sheet.id,
            correlationId,
            producer: 'evaluation-service',
            payload: {
              answerSheetId: sheet.id,
              answerKeyVersionId: keyVer.id,
              rawMarks: evalResult.rawMarksString,
            },
          })
        );
      }

      const completedJob = await repo.updateScoringJob(job.id, {
        status: 'COMPLETED',
        processedSheets: scoredCount,
        completedAt: new Date(),
      });

      return { job: completedJob, scoredCount, skippedDuplicates };
    });
  }

  getScanningSummary() {
    return this.repository.getScanningSummary();
  }

  getEvaluationSummary() {
    return this.repository.getEvaluationSummary();
  }
}
