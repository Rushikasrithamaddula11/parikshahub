import type { DomainEvent, ExactQuestionRule, ExactSheetEvaluationResult } from '@parikshahub/shared';

export type ScanBatchStatus =
  | 'UPLOADING'
  | 'INTERRUPTED'
  | 'COMPLETED'
  | 'DUPLICATE_DETECTED'
  | 'FAILED';

export type SheetProcessingStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'PROCESSED'
  | 'REVIEW_REQUIRED'
  | 'FAILED';

export type SheetReviewStatus =
  | 'NOT_REQUIRED'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CORRECTED';

export type AnswerKeyStage = 'DRAFT' | 'PROVISIONAL' | 'REVISED' | 'FINAL';

export interface ScanBatchRecord {
  id: string;
  externalBatchId: string;
  sourceAgency: string;
  totalFiles: number;
  uploadedFiles: number;
  processedFiles: number;
  failedFiles: number;
  batchChecksum: string;
  status: ScanBatchStatus;
  expectedChunkNumbers: number[];
  startedAt: Date;
  completedAt: Date | null;
}

export interface ScanUploadChunkRecord {
  id: string;
  scanBatchId: string;
  chunkNumber: number;
  chunkChecksum: string;
  storageKey: string;
  sizeBytes: number;
  uploadedAt: Date;
}

export interface AnswerSheetRecord {
  id: string;
  candidateId: string;
  applicationId: string;
  examShiftId: string;
  examPaperId: string;
  scanBatchId: string;
  storageKey: string;
  fileChecksum: string;
  uploadStatus: 'PENDING' | 'UPLOADED' | 'FAILED';
  processingStatus: SheetProcessingStatus;
  reviewStatus: SheetReviewStatus;
  extractedResponses: Record<number, string | null>;
  ocrConfidence: number | null;
  receivedAt: Date;
  processedAt: Date | null;
}

export interface ManualReviewAuditRecord {
  id: string;
  reviewCaseId: string;
  reviewerId: string;
  action: 'APPROVE' | 'REJECT' | 'CORRECT';
  reason: string;
  previousResponses: Record<number, string | null> | null;
  newResponses: Record<number, string | null> | null;
  createdAt: Date;
}

export interface ManualReviewCaseRecord {
  id: string;
  answerSheetId: string;
  candidateId: string;
  examShiftId: string;
  storageKey: string;
  reasonCode: string;
  reasonDetails: string;
  originalResponses: Record<number, string | null> | null;
  correctedResponses: Record<number, string | null> | null;
  status: SheetReviewStatus;
  reviewerId: string | null;
  reviewerNotes: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
  audits: ManualReviewAuditRecord[];
}

export interface AnswerKeyVersionRecord {
  id: string;
  answerKeyId: string;
  versionNumber: number;
  stage: AnswerKeyStage;
  changeReason: string | null;
  createdBy: string | null;
  publishedBy: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  rules: ExactQuestionRule[];
}

export interface AnswerKeyRecord {
  id: string;
  paperId: string;
  examCycleCode: string;
  currentVersionNo: number;
  stage: AnswerKeyStage;
  createdAt: Date;
  updatedAt: Date;
  versions: AnswerKeyVersionRecord[];
}

export interface ScoringJobRecord {
  id: string;
  examCycleCode: string;
  jobType: 'INITIAL_SCORING' | 'RECALCULATION' | 'MANUAL_CORRECTION';
  answerKeyVersionId: string;
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  totalSheets: number;
  processedSheets: number;
  failedSheets: number;
  retryCount: number;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
}

export interface SheetScoreRecord {
  id: string;
  scoringJobId: string;
  answerKeyVersionId: string;
  answerSheetId: string;
  candidateId: string;
  rawMarksString: string;
  rawCentimarks: number;
  correctAnswers: number;
  wrongAnswers: number;
  unansweredQuestions: number;
  droppedQuestions: number;
  scoringStatus: 'SCORED';
  scoredAt: Date;
  questionResults: ExactSheetEvaluationResult['questionResults'];
}

export interface ScanningSummary {
  totalBatches: number;
  uploadingBatches: number;
  completedBatches: number;
  failedBatches: number;
  duplicateBatchesDetected: number;
  totalSheetsReceived: number;
  processedSheets: number;
  pendingReviewCount: number;
}

export interface EvaluationSummary {
  sheetsAwaitingEvaluation: number;
  scoredSheets: number;
  failedSheets: number;
  activeScoringJobs: number;
  totalAnswerKeys: number;
  latestKeyVersionNo: number | null;
}

export interface EvaluationPhase4Repository {
  withTransaction<T>(fn: (repo: EvaluationPhase4Repository) => Promise<T>): Promise<T>;

  // Scanning batches & chunks
  findBatchById(batchId: string): Promise<ScanBatchRecord | null>;
  findBatchByExternalIdOrChecksum(externalBatchId: string, batchChecksum: string): Promise<ScanBatchRecord | null>;
  createScanBatch(input: {
    externalBatchId: string;
    sourceAgency: string;
    totalFiles: number;
    batchChecksum: string;
    expectedChunkNumbers: number[];
  }): Promise<ScanBatchRecord>;
  incrementDuplicateBatchCount(): Promise<void>;
  updateScanBatch(batchId: string, patch: Partial<ScanBatchRecord>): Promise<ScanBatchRecord>;
  listChunksByBatch(batchId: string): Promise<ScanUploadChunkRecord[]>;
  upsertChunk(input: {
    scanBatchId: string;
    chunkNumber: number;
    chunkChecksum: string;
    storageKey: string;
    sizeBytes: number;
  }): Promise<{ chunk: ScanUploadChunkRecord; duplicate: boolean }>;

  // Answer sheets
  findAnswerSheetById(id: string): Promise<AnswerSheetRecord | null>;
  findAnswerSheetByChecksum(fileChecksum: string): Promise<AnswerSheetRecord | null>;
  createAnswerSheet(input: {
    candidateId: string;
    applicationId: string;
    examShiftId: string;
    examPaperId: string;
    scanBatchId: string;
    storageKey: string;
    fileChecksum: string;
    extractedResponses?: Record<number, string | null>;
    ocrConfidence?: number | null;
  }): Promise<AnswerSheetRecord>;
  updateAnswerSheet(id: string, patch: Partial<AnswerSheetRecord>): Promise<AnswerSheetRecord>;
  listAnswerSheetsByPaper(examPaperId: string): Promise<AnswerSheetRecord[]>;
  listSheetsByBatch(batchId: string): Promise<AnswerSheetRecord[]>;

  // Manual reviews
  createReviewCase(input: {
    answerSheetId: string;
    candidateId: string;
    examShiftId: string;
    storageKey: string;
    reasonCode: string;
    reasonDetails: string;
    originalResponses: Record<number, string | null> | null;
  }): Promise<ManualReviewCaseRecord>;
  listPendingReviews(): Promise<ManualReviewCaseRecord[]>;
  findReviewCaseById(id: string): Promise<ManualReviewCaseRecord | null>;
  resolveReviewCase(input: {
    reviewCaseId: string;
    reviewerId: string;
    action: 'APPROVE' | 'REJECT' | 'CORRECT';
    reason: string;
    status: SheetReviewStatus;
    correctedResponses?: Record<number, string | null>;
  }): Promise<ManualReviewCaseRecord>;

  // Answer keys & versions
  listAnswerKeys(): Promise<AnswerKeyRecord[]>;
  findAnswerKeyById(id: string): Promise<AnswerKeyRecord | null>;
  findAnswerKeyVersionById(versionId: string): Promise<AnswerKeyVersionRecord | null>;
  createAnswerKey(input: {
    paperId: string;
    examCycleCode: string;
    createdBy: string;
    changeReason?: string;
    rules: ExactQuestionRule[];
  }): Promise<AnswerKeyRecord>;
  publishAnswerKeyVersion(input: {
    answerKeyId: string;
    versionId: string;
    stage: AnswerKeyStage;
    publishedBy: string;
  }): Promise<AnswerKeyVersionRecord>;
  createAnswerKeyRevision(input: {
    answerKeyId: string;
    createdBy: string;
    changeReason: string;
    rules: ExactQuestionRule[];
    publishImmediately: boolean;
  }): Promise<AnswerKeyVersionRecord>;

  // Scoring jobs & immutable per-version scores
  createScoringJob(input: {
    examCycleCode: string;
    jobType: ScoringJobRecord['jobType'];
    answerKeyVersionId: string;
    totalSheets: number;
  }): Promise<ScoringJobRecord>;
  updateScoringJob(id: string, patch: Partial<ScoringJobRecord>): Promise<ScoringJobRecord>;
  findScoreBySheetAndKeyVersion(
    answerSheetId: string,
    answerKeyVersionId: string
  ): Promise<SheetScoreRecord | null>;
  listScoresBySheet(answerSheetId: string): Promise<SheetScoreRecord[]>;
  saveSheetScore(input: {
    scoringJobId: string;
    answerKeyVersionId: string;
    answerSheetId: string;
    candidateId: string;
    evaluation: ExactSheetEvaluationResult;
  }): Promise<SheetScoreRecord>;

  // Summaries & outbox
  getScanningSummary(): Promise<ScanningSummary>;
  getEvaluationSummary(): Promise<EvaluationSummary>;
  enqueueOutboxEvent(event: DomainEvent): Promise<void>;
  listOutboxEvents(): Promise<DomainEvent[]>;
}
