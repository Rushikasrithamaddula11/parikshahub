-- CreateEnum
CREATE TYPE "AnswerKeyStage" AS ENUM ('DRAFT', 'PROVISIONAL', 'REVISED', 'FINAL');

-- CreateEnum
CREATE TYPE "ObjectionStatus" AS ENUM ('PENDING_PAYMENT', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ObjectionPaymentStatus" AS ENUM ('INITIATED', 'SUCCEEDED', 'FAILED', 'REFUND_INITIATED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "ScoringJobType" AS ENUM ('INITIAL_SCORING', 'RECALCULATION', 'MANUAL_CORRECTION');

-- CreateEnum
CREATE TYPE "ScoringJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'SUPERSEDED', 'WITHHELD');

-- CreateEnum
CREATE TYPE "ScanBatchUploadStatus" AS ENUM ('UPLOADING', 'INTERRUPTED', 'COMPLETED', 'DUPLICATE_DETECTED', 'FAILED');

-- CreateEnum
CREATE TYPE "SheetUploadStatus" AS ENUM ('PENDING', 'UPLOADED', 'FAILED');

-- CreateEnum
CREATE TYPE "SheetProcessingStatus" AS ENUM ('PENDING', 'PROCESSING', 'PROCESSED', 'REVIEW_REQUIRED', 'FAILED');

-- CreateEnum
CREATE TYPE "SheetReviewStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'APPROVED', 'REJECTED', 'CORRECTED');

-- CreateEnum
CREATE TYPE "QuestionEvaluationStatus" AS ENUM ('CORRECT', 'WRONG', 'UNANSWERED', 'DROPPED');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PUBLISHED', 'FAILED');

-- CreateTable
CREATE TABLE "ExamPaper" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "paperCode" TEXT NOT NULL,
    "shiftCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "totalMarks" DECIMAL(7,2) NOT NULL,
    "questionCount" INTEGER NOT NULL DEFAULT 150,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamPaper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamQuestion" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "questionNo" INTEGER NOT NULL,
    "sectionName" TEXT,
    "questionType" TEXT NOT NULL DEFAULT 'MCQ_SINGLE',
    "maxMarks" DECIMAL(4,2) NOT NULL DEFAULT 1.00,
    "negativeMarks" DECIMAL(4,2) NOT NULL DEFAULT 0.25,

    CONSTRAINT "ExamQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanBatch" (
    "id" TEXT NOT NULL,
    "externalBatchId" TEXT NOT NULL,
    "sourceAgency" TEXT NOT NULL,
    "totalFiles" INTEGER NOT NULL,
    "uploadedFiles" INTEGER NOT NULL DEFAULT 0,
    "processedFiles" INTEGER NOT NULL DEFAULT 0,
    "failedFiles" INTEGER NOT NULL DEFAULT 0,
    "batchChecksum" TEXT NOT NULL,
    "status" "ScanBatchUploadStatus" NOT NULL DEFAULT 'UPLOADING',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScanBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanUploadChunk" (
    "id" TEXT NOT NULL,
    "scanBatchId" TEXT NOT NULL,
    "chunkNumber" INTEGER NOT NULL,
    "chunkChecksum" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "uploadStatus" "SheetUploadStatus" NOT NULL DEFAULT 'UPLOADED',
    "sizeBytes" INTEGER NOT NULL DEFAULT 0,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScanUploadChunk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnswerSheet" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "examShiftId" TEXT NOT NULL,
    "examPaperId" TEXT NOT NULL,
    "scanBatchId" TEXT NOT NULL,
    "storageBucket" TEXT NOT NULL DEFAULT 'answer-sheets',
    "storageKey" TEXT NOT NULL,
    "fileChecksum" TEXT NOT NULL,
    "uploadStatus" "SheetUploadStatus" NOT NULL DEFAULT 'UPLOADED',
    "processingStatus" "SheetProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "reviewStatus" "SheetReviewStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "extractedResponses" JSONB,
    "ocrConfidence" DECIMAL(5,2),
    "ocrAdapterName" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnswerSheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManualReviewCase" (
    "id" TEXT NOT NULL,
    "answerSheetId" TEXT NOT NULL,
    "reasonCode" TEXT NOT NULL,
    "reasonDetails" TEXT NOT NULL,
    "originalResponses" JSONB,
    "correctedResponses" JSONB,
    "status" "SheetReviewStatus" NOT NULL DEFAULT 'PENDING',
    "reviewerId" TEXT,
    "reviewerNotes" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ManualReviewCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManualReviewAudit" (
    "id" TEXT NOT NULL,
    "reviewCaseId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "previousResponses" JSONB,
    "newResponses" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ManualReviewAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnswerKey" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "currentVersionNo" INTEGER NOT NULL DEFAULT 1,
    "stage" "AnswerKeyStage" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnswerKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnswerKeyVersion" (
    "id" TEXT NOT NULL,
    "answerKeyId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "stage" "AnswerKeyStage" NOT NULL,
    "changeReason" TEXT,
    "createdBy" TEXT,
    "publishedBy" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnswerKeyVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcceptedAnswer" (
    "id" TEXT NOT NULL,
    "answerKeyVersionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "optionCode" TEXT NOT NULL,

    CONSTRAINT "AcceptedAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DroppedQuestion" (
    "id" TEXT NOT NULL,
    "answerKeyVersionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DroppedQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnswerObjection" (
    "id" TEXT NOT NULL,
    "answerKeyVersionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "proposedOption" TEXT,
    "rationale" TEXT NOT NULL,
    "evidenceObjectKey" TEXT,
    "status" "ObjectionStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "resolutionNotes" TEXT,
    "resolvedBy" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnswerObjection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ObjectionPayment" (
    "id" TEXT NOT NULL,
    "objectionId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "amountInMinorUnits" INTEGER NOT NULL DEFAULT 10000,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" "ObjectionPaymentStatus" NOT NULL DEFAULT 'INITIATED',
    "gatewayReference" TEXT,
    "refundReference" TEXT,
    "refundedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ObjectionPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoringJob" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "jobType" "ScoringJobType" NOT NULL DEFAULT 'INITIAL_SCORING',
    "answerKeyVersionId" TEXT NOT NULL,
    "status" "ScoringJobStatus" NOT NULL DEFAULT 'QUEUED',
    "totalSheets" INTEGER NOT NULL DEFAULT 0,
    "processedSheets" INTEGER NOT NULL DEFAULT 0,
    "failedSheets" INTEGER NOT NULL DEFAULT 0,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScoringJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SheetScore" (
    "id" TEXT NOT NULL,
    "scoringJobId" TEXT NOT NULL,
    "answerKeyVersionId" TEXT NOT NULL,
    "answerSheetId" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "shiftCode" TEXT NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "wrongCount" INTEGER NOT NULL,
    "blankCount" INTEGER NOT NULL,
    "droppedCount" INTEGER NOT NULL,
    "rawScore" DECIMAL(7,2) NOT NULL,
    "scoringStatus" TEXT NOT NULL DEFAULT 'SCORED',
    "currentRevisionNo" INTEGER NOT NULL DEFAULT 1,
    "scoredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SheetScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SheetQuestionResponse" (
    "id" TEXT NOT NULL,
    "sheetScoreId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "candidateAnswer" TEXT,
    "evaluationStatus" "QuestionEvaluationStatus" NOT NULL,
    "awardedMarks" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "SheetQuestionResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoreRevision" (
    "id" TEXT NOT NULL,
    "sheetScoreId" TEXT NOT NULL,
    "revisionNo" INTEGER NOT NULL,
    "previousRaw" DECIMAL(7,2) NOT NULL,
    "revisedRaw" DECIMAL(7,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScoreRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NormalisationVersion" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "versionNo" INTEGER NOT NULL,
    "formulaName" TEXT NOT NULL DEFAULT 'z-score-linear-v1',
    "overallMean" DECIMAL(10,6) NOT NULL,
    "overallStdDev" DECIMAL(10,6) NOT NULL,
    "totalCandidates" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NormalisationVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShiftStatistics" (
    "id" TEXT NOT NULL,
    "normalisationVersionId" TEXT NOT NULL,
    "shiftCode" TEXT NOT NULL,
    "candidateCount" INTEGER NOT NULL,
    "shiftMean" DECIMAL(10,6) NOT NULL,
    "shiftStdDev" DECIMAL(10,6) NOT NULL,
    "minRawScore" DECIMAL(7,2) NOT NULL,
    "maxRawScore" DECIMAL(7,2) NOT NULL,

    CONSTRAINT "ShiftStatistics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateResult" (
    "id" TEXT NOT NULL,
    "normalisationVersionId" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "shiftCode" TEXT NOT NULL,
    "rawScore" DECIMAL(7,2) NOT NULL,
    "normalisedScore" DECIMAL(7,2) NOT NULL,
    "wrongCount" INTEGER NOT NULL,
    "candidateDob" DATE NOT NULL,
    "rank" INTEGER NOT NULL,
    "tieBreakApplied" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeritList" (
    "id" TEXT NOT NULL,
    "normalisationVersionId" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'OVERALL',
    "storageBucket" TEXT,
    "storageObjectKey" TEXT,
    "candidateCount" INTEGER NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MeritList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResultPublication" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "publicationNo" INTEGER NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "storageBucket" TEXT,
    "storageObjectKey" TEXT,
    "checksumSha256" TEXT,
    "publishedBy" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResultPublication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResultRevision" (
    "id" TEXT NOT NULL,
    "resultPublicationId" TEXT NOT NULL,
    "revisionNo" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "previousStatus" "PublicationStatus" NOT NULL,
    "newStatus" "PublicationStatus" NOT NULL,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResultRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutboxEvent" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "eventVersion" INTEGER NOT NULL DEFAULT 1,
    "aggregateId" TEXT NOT NULL,
    "correlationId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),

    CONSTRAINT "OutboxEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InboxEvent" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "consumerName" TEXT NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InboxEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExamPaper_examCycleCode_paperCode_shiftCode_key" ON "ExamPaper"("examCycleCode", "paperCode", "shiftCode");

-- CreateIndex
CREATE UNIQUE INDEX "ExamQuestion_paperId_questionNo_key" ON "ExamQuestion"("paperId", "questionNo");

-- CreateIndex
CREATE UNIQUE INDEX "ScanBatch_externalBatchId_key" ON "ScanBatch"("externalBatchId");

-- CreateIndex
CREATE UNIQUE INDEX "ScanBatch_batchChecksum_key" ON "ScanBatch"("batchChecksum");

-- CreateIndex
CREATE INDEX "ScanBatch_status_sourceAgency_idx" ON "ScanBatch"("status", "sourceAgency");

-- CreateIndex
CREATE UNIQUE INDEX "ScanUploadChunk_storageKey_key" ON "ScanUploadChunk"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "ScanUploadChunk_scanBatchId_chunkNumber_key" ON "ScanUploadChunk"("scanBatchId", "chunkNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerSheet_storageKey_key" ON "AnswerSheet"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerSheet_fileChecksum_key" ON "AnswerSheet"("fileChecksum");

-- CreateIndex
CREATE INDEX "AnswerSheet_processingStatus_reviewStatus_idx" ON "AnswerSheet"("processingStatus", "reviewStatus");

-- CreateIndex
CREATE INDEX "AnswerSheet_scanBatchId_idx" ON "AnswerSheet"("scanBatchId");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerSheet_candidateId_examShiftId_key" ON "AnswerSheet"("candidateId", "examShiftId");

-- CreateIndex
CREATE INDEX "ManualReviewCase_status_createdAt_idx" ON "ManualReviewCase"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ManualReviewCase_answerSheetId_idx" ON "ManualReviewCase"("answerSheetId");

-- CreateIndex
CREATE INDEX "ManualReviewAudit_reviewCaseId_idx" ON "ManualReviewAudit"("reviewCaseId");

-- CreateIndex
CREATE INDEX "AnswerKey_examCycleCode_stage_idx" ON "AnswerKey"("examCycleCode", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerKey_paperId_key" ON "AnswerKey"("paperId");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerKeyVersion_answerKeyId_versionNumber_key" ON "AnswerKeyVersion"("answerKeyId", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AcceptedAnswer_answerKeyVersionId_questionId_optionCode_key" ON "AcceptedAnswer"("answerKeyVersionId", "questionId", "optionCode");

-- CreateIndex
CREATE UNIQUE INDEX "DroppedQuestion_answerKeyVersionId_questionId_key" ON "DroppedQuestion"("answerKeyVersionId", "questionId");

-- CreateIndex
CREATE INDEX "AnswerObjection_answerKeyVersionId_status_idx" ON "AnswerObjection"("answerKeyVersionId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerObjection_candidateId_answerKeyVersionId_questionId_key" ON "AnswerObjection"("candidateId", "answerKeyVersionId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "ObjectionPayment_objectionId_key" ON "ObjectionPayment"("objectionId");

-- CreateIndex
CREATE UNIQUE INDEX "ObjectionPayment_idempotencyKey_key" ON "ObjectionPayment"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "ObjectionPayment_gatewayReference_key" ON "ObjectionPayment"("gatewayReference");

-- CreateIndex
CREATE UNIQUE INDEX "ObjectionPayment_refundReference_key" ON "ObjectionPayment"("refundReference");

-- CreateIndex
CREATE INDEX "ScoringJob_examCycleCode_status_idx" ON "ScoringJob"("examCycleCode", "status");

-- CreateIndex
CREATE INDEX "SheetScore_examCycleCode_shiftCode_idx" ON "SheetScore"("examCycleCode", "shiftCode");

-- CreateIndex
CREATE INDEX "SheetScore_examCycleCode_rollNumber_idx" ON "SheetScore"("examCycleCode", "rollNumber");

-- CreateIndex
CREATE UNIQUE INDEX "SheetScore_answerSheetId_answerKeyVersionId_key" ON "SheetScore"("answerSheetId", "answerKeyVersionId");

-- CreateIndex
CREATE UNIQUE INDEX "SheetQuestionResponse_sheetScoreId_questionId_key" ON "SheetQuestionResponse"("sheetScoreId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "ScoreRevision_sheetScoreId_revisionNo_key" ON "ScoreRevision"("sheetScoreId", "revisionNo");

-- CreateIndex
CREATE UNIQUE INDEX "NormalisationVersion_examCycleCode_versionNo_key" ON "NormalisationVersion"("examCycleCode", "versionNo");

-- CreateIndex
CREATE UNIQUE INDEX "ShiftStatistics_normalisationVersionId_shiftCode_key" ON "ShiftStatistics"("normalisationVersionId", "shiftCode");

-- CreateIndex
CREATE INDEX "CandidateResult_normalisationVersionId_rank_idx" ON "CandidateResult"("normalisationVersionId", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateResult_normalisationVersionId_rollNumber_key" ON "CandidateResult"("normalisationVersionId", "rollNumber");

-- CreateIndex
CREATE UNIQUE INDEX "MeritList_normalisationVersionId_category_key" ON "MeritList"("normalisationVersionId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "ResultPublication_examCycleCode_publicationNo_key" ON "ResultPublication"("examCycleCode", "publicationNo");

-- CreateIndex
CREATE UNIQUE INDEX "ResultRevision_resultPublicationId_revisionNo_key" ON "ResultRevision"("resultPublicationId", "revisionNo");

-- CreateIndex
CREATE UNIQUE INDEX "OutboxEvent_eventId_key" ON "OutboxEvent"("eventId");

-- CreateIndex
CREATE INDEX "OutboxEvent_status_nextAttemptAt_idx" ON "OutboxEvent"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "InboxEvent_processedAt_idx" ON "InboxEvent"("processedAt");

-- CreateIndex
CREATE UNIQUE INDEX "InboxEvent_eventId_consumerName_key" ON "InboxEvent"("eventId", "consumerName");

-- AddForeignKey
ALTER TABLE "ExamQuestion" ADD CONSTRAINT "ExamQuestion_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ExamPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanUploadChunk" ADD CONSTRAINT "ScanUploadChunk_scanBatchId_fkey" FOREIGN KEY ("scanBatchId") REFERENCES "ScanBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerSheet" ADD CONSTRAINT "AnswerSheet_examPaperId_fkey" FOREIGN KEY ("examPaperId") REFERENCES "ExamPaper"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerSheet" ADD CONSTRAINT "AnswerSheet_scanBatchId_fkey" FOREIGN KEY ("scanBatchId") REFERENCES "ScanBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualReviewCase" ADD CONSTRAINT "ManualReviewCase_answerSheetId_fkey" FOREIGN KEY ("answerSheetId") REFERENCES "AnswerSheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualReviewAudit" ADD CONSTRAINT "ManualReviewAudit_reviewCaseId_fkey" FOREIGN KEY ("reviewCaseId") REFERENCES "ManualReviewCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerKey" ADD CONSTRAINT "AnswerKey_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ExamPaper"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerKeyVersion" ADD CONSTRAINT "AnswerKeyVersion_answerKeyId_fkey" FOREIGN KEY ("answerKeyId") REFERENCES "AnswerKey"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcceptedAnswer" ADD CONSTRAINT "AcceptedAnswer_answerKeyVersionId_fkey" FOREIGN KEY ("answerKeyVersionId") REFERENCES "AnswerKeyVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcceptedAnswer" ADD CONSTRAINT "AcceptedAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ExamQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DroppedQuestion" ADD CONSTRAINT "DroppedQuestion_answerKeyVersionId_fkey" FOREIGN KEY ("answerKeyVersionId") REFERENCES "AnswerKeyVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DroppedQuestion" ADD CONSTRAINT "DroppedQuestion_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ExamQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerObjection" ADD CONSTRAINT "AnswerObjection_answerKeyVersionId_fkey" FOREIGN KEY ("answerKeyVersionId") REFERENCES "AnswerKeyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerObjection" ADD CONSTRAINT "AnswerObjection_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ExamQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ObjectionPayment" ADD CONSTRAINT "ObjectionPayment_objectionId_fkey" FOREIGN KEY ("objectionId") REFERENCES "AnswerObjection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoringJob" ADD CONSTRAINT "ScoringJob_answerKeyVersionId_fkey" FOREIGN KEY ("answerKeyVersionId") REFERENCES "AnswerKeyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SheetScore" ADD CONSTRAINT "SheetScore_scoringJobId_fkey" FOREIGN KEY ("scoringJobId") REFERENCES "ScoringJob"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SheetScore" ADD CONSTRAINT "SheetScore_answerKeyVersionId_fkey" FOREIGN KEY ("answerKeyVersionId") REFERENCES "AnswerKeyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SheetScore" ADD CONSTRAINT "SheetScore_answerSheetId_fkey" FOREIGN KEY ("answerSheetId") REFERENCES "AnswerSheet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SheetQuestionResponse" ADD CONSTRAINT "SheetQuestionResponse_sheetScoreId_fkey" FOREIGN KEY ("sheetScoreId") REFERENCES "SheetScore"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SheetQuestionResponse" ADD CONSTRAINT "SheetQuestionResponse_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ExamQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreRevision" ADD CONSTRAINT "ScoreRevision_sheetScoreId_fkey" FOREIGN KEY ("sheetScoreId") REFERENCES "SheetScore"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShiftStatistics" ADD CONSTRAINT "ShiftStatistics_normalisationVersionId_fkey" FOREIGN KEY ("normalisationVersionId") REFERENCES "NormalisationVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateResult" ADD CONSTRAINT "CandidateResult_normalisationVersionId_fkey" FOREIGN KEY ("normalisationVersionId") REFERENCES "NormalisationVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeritList" ADD CONSTRAINT "MeritList_normalisationVersionId_fkey" FOREIGN KEY ("normalisationVersionId") REFERENCES "NormalisationVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultRevision" ADD CONSTRAINT "ResultRevision_resultPublicationId_fkey" FOREIGN KEY ("resultPublicationId") REFERENCES "ResultPublication"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- =============================================================================
-- PARIKSHAHUB Phase 4 Critical PostgreSQL Integrity Constraints
-- =============================================================================

ALTER TABLE "ScanBatch"
  ADD CONSTRAINT "chk_scan_batch_counts_non_negative"
  CHECK (
    "totalFiles" >= 0
    AND "uploadedFiles" >= 0
    AND "processedFiles" >= 0
    AND "failedFiles" >= 0
  );

ALTER TABLE "ScoringJob"
  ADD CONSTRAINT "chk_scoring_job_counts_non_negative"
  CHECK (
    "totalSheets" >= 0
    AND "processedSheets" >= 0
    AND "failedSheets" >= 0
    AND "retryCount" >= 0
  );

ALTER TABLE "SheetScore"
  ADD CONSTRAINT "chk_sheet_score_counts_non_negative_p4"
  CHECK (
    "correctCount" >= 0
    AND "wrongCount" >= 0
    AND "blankCount" >= 0
    AND "droppedCount" >= 0
  );
