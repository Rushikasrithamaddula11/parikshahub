import {
  EVENT_TYPES,
  createDomainEvent,
  evaluateAnswerSheetExact,
  type DomainEvent,
  type ExactQuestionRule,
  type ExactSheetEvaluationResult,
  type Logger,
} from '@parikshahub/shared';
import type { OcrAdapter, OcrScanInput } from './ocr-adapter';

export interface WorkerSheetItem {
  answerSheetId: string;
  candidateId: string;
  examShiftId: string;
  storageKey: string;
  fileChecksum: string;
  expectedQuestionCount: number;
  responses: Record<number, string | null>;
  simulatedCondition?: OcrScanInput['simulatedCondition'];
}

export interface SheetScoreSnapshot {
  answerSheetId: string;
  candidateId: string;
  answerKeyVersionId: string;
  evaluation: ExactSheetEvaluationResult;
  scoredAt: string;
}

/**
 * Reliable, idempotent scanning worker processor.
 * Supports simulated crash/restart without skipping or double-processing sheets.
 */
export async function processScannedSheetsBatch(params: {
  sheets: WorkerSheetItem[];
  ocrAdapter: OcrAdapter;
  logger: Logger;
  alreadyProcessedIds: Set<string>;
  stopAfterProcessed?: number;
  onProcessed: (sheet: WorkerSheetItem, responses: Record<number, string | null>, confidence: number) => Promise<void>;
  onReviewRequired: (sheet: WorkerSheetItem, reasonCode: string, reasonDetails: string, responses: Record<number, string | null>) => Promise<void>;
  onEvent?: (event: DomainEvent) => Promise<void>;
}): Promise<{
  processed: number;
  reviewQueued: number;
  skippedDuplicates: number;
  interrupted: boolean;
}> {
  let processed = 0;
  let reviewQueued = 0;
  let skippedDuplicates = 0;

  for (const sheet of params.sheets) {
    if (params.stopAfterProcessed !== undefined && processed >= params.stopAfterProcessed) {
      params.logger.warn('Scanning worker interrupted; safe to resume on restart', {
        processed,
        reviewQueued,
      });
      return { processed, reviewQueued, skippedDuplicates, interrupted: true };
    }

    if (params.alreadyProcessedIds.has(sheet.answerSheetId)) {
      skippedDuplicates += 1;
      continue;
    }

    const scan = await params.ocrAdapter.scanSheet({
      answerSheetId: sheet.answerSheetId,
      candidateId: sheet.candidateId,
      expectedQuestionCount: sheet.expectedQuestionCount,
      storageKey: sheet.storageKey,
      fileChecksum: sheet.fileChecksum,
      simulatedCondition: sheet.simulatedCondition,
      rawMockResponses: sheet.responses,
    });

    if (!scan.ok) {
      await params.onReviewRequired(
        sheet,
        scan.reviewReasonCode ?? 'AMBIGUOUS_OCR_OUTPUT',
        scan.reviewReasonDetails ?? 'Manual review required',
        scan.responses
      );
      params.alreadyProcessedIds.add(sheet.answerSheetId);
      reviewQueued += 1;
      await params.onEvent?.(
        createDomainEvent({
          eventType: EVENT_TYPES.ANSWER_SHEET_REVIEW_REQUIRED,
          aggregateId: sheet.answerSheetId,
          producer: 'scanning-scoring-worker',
          payload: {
            answerSheetId: sheet.answerSheetId,
            reasonCode: scan.reviewReasonCode,
            confidencePercent: scan.confidencePercent,
          },
        })
      );
      continue;
    }

    await params.onProcessed(sheet, scan.responses, scan.confidencePercent);
    params.alreadyProcessedIds.add(sheet.answerSheetId);
    processed += 1;

    await params.onEvent?.(
      createDomainEvent({
        eventType: EVENT_TYPES.ANSWER_SHEET_PROCESSED,
        aggregateId: sheet.answerSheetId,
        producer: 'scanning-scoring-worker',
        payload: {
          answerSheetId: sheet.answerSheetId,
          candidateId: sheet.candidateId,
          adapterName: scan.adapterName,
          confidencePercent: scan.confidencePercent,
        },
      })
    );
  }

  return { processed, reviewQueued, skippedDuplicates, interrupted: false };
}

/**
 * Reliable, idempotent scoring worker processor using exact integer-scaled arithmetic.
 * Guarantees each (answerSheetId, answerKeyVersionId) is scored at most once.
 */
export async function processScoringBatch(params: {
  sheets: Array<{
    answerSheetId: string;
    candidateId: string;
    responses: Record<number, string | null>;
  }>;
  answerKeyVersionId: string;
  rules: ExactQuestionRule[];
  existingScoreKeys: Set<string>;
  stopAfterScored?: number;
  onScoreCommitted: (snapshot: SheetScoreSnapshot) => Promise<void>;
  onEvent?: (event: DomainEvent) => Promise<void>;
}): Promise<{
  scored: number;
  skippedDuplicates: number;
  interrupted: boolean;
}> {
  let scored = 0;
  let skippedDuplicates = 0;

  for (const sheet of params.sheets) {
    if (params.stopAfterScored !== undefined && scored >= params.stopAfterScored) {
      return { scored, skippedDuplicates, interrupted: true };
    }

    const scoreKey = `${sheet.answerSheetId}:${params.answerKeyVersionId}`;
    if (params.existingScoreKeys.has(scoreKey)) {
      skippedDuplicates += 1;
      continue;
    }

    const evaluation = evaluateAnswerSheetExact({
      rules: params.rules,
      responses: sheet.responses,
    });

    const snapshot: SheetScoreSnapshot = {
      answerSheetId: sheet.answerSheetId,
      candidateId: sheet.candidateId,
      answerKeyVersionId: params.answerKeyVersionId,
      evaluation,
      scoredAt: new Date().toISOString(),
    };

    await params.onScoreCommitted(snapshot);
    params.existingScoreKeys.add(scoreKey);
    scored += 1;

    await params.onEvent?.(
      createDomainEvent({
        eventType: EVENT_TYPES.SHEET_SCORED,
        aggregateId: sheet.answerSheetId,
        producer: 'scanning-scoring-worker',
        payload: {
          answerSheetId: sheet.answerSheetId,
          candidateId: sheet.candidateId,
          answerKeyVersionId: params.answerKeyVersionId,
          rawMarks: evaluation.rawMarksString,
        },
      })
    );
  }

  return { scored, skippedDuplicates, interrupted: false };
}
