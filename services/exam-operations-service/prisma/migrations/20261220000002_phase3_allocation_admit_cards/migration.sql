-- CreateEnum
CREATE TYPE "AllocationRunStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'ROLLED_BACK');

-- CreateEnum
CREATE TYPE "SeatAllocationStatus" AS ENUM ('PENDING', 'ALLOCATED', 'WAITLISTED', 'UNALLOCATED', 'CANCELLED', 'REALLOCATED');

-- CreateEnum
CREATE TYPE "AdmitCardStatus" AS ENUM ('PENDING', 'GENERATING', 'GENERATED', 'FAILED', 'REPLACED', 'INVALID', 'REVOKED');

-- CreateEnum
CREATE TYPE "AdmitCardJobPriority" AS ENUM ('NORMAL', 'HIGH_PRIORITY_REISSUE');

-- CreateEnum
CREATE TYPE "BatchJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'PAUSED', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ScanBatchStatus" AS ENUM ('UPLOADING', 'RECEIVED', 'PROCESSING', 'COMPLETED', 'DUPLICATE_REJECTED', 'FAILED');

-- CreateEnum
CREATE TYPE "AnswerSheetStatus" AS ENUM ('UPLOADED', 'RECEIVED', 'QUALITY_FLAGGED', 'VERIFIED', 'DISPATCHED_FOR_SCORING');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PUBLISHED', 'FAILED');

-- CreateTable
CREATE TABLE "District" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "zone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "District_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExaminationCentre" (
    "id" TEXT NOT NULL,
    "centreCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "postalCode" TEXT NOT NULL,
    "hasGroundFloor" BOOLEAN NOT NULL DEFAULT true,
    "hasScribeRooms" BOOLEAN NOT NULL DEFAULT true,
    "isAccessibleReady" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExaminationCentre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamShift" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "shiftCode" TEXT NOT NULL,
    "examDate" DATE NOT NULL,
    "shiftNumber" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "reportingTime" TEXT NOT NULL DEFAULT '08:00',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamShift_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CentreCapacity" (
    "id" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "totalSeats" INTEGER NOT NULL,
    "allocatedSeats" INTEGER NOT NULL DEFAULT 0,
    "accessibleSeats" INTEGER NOT NULL DEFAULT 0,
    "allocatedAccessibleSeats" INTEGER NOT NULL DEFAULT 0,
    "scribeSeats" INTEGER NOT NULL DEFAULT 0,
    "allocatedScribeSeats" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CentreCapacity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateAccessibilityRequirement" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "applicationNo" TEXT NOT NULL,
    "candidateName" TEXT NOT NULL,
    "registrationNo" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL,
    "isEligible" BOOLEAN NOT NULL DEFAULT true,
    "districtPreferences" TEXT[],
    "requiresGroundFloor" BOOLEAN NOT NULL DEFAULT false,
    "requiresScribe" BOOLEAN NOT NULL DEFAULT false,
    "photoVersion" INTEGER NOT NULL DEFAULT 1,
    "photoObjectKey" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CandidateAccessibilityRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AllocationRun" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "runNumber" INTEGER NOT NULL,
    "algorithmVersion" TEXT NOT NULL DEFAULT 'v2-deterministic-accessible',
    "deterministicSeed" TEXT NOT NULL,
    "inputSnapshotHash" TEXT NOT NULL DEFAULT '',
    "status" "AllocationRunStatus" NOT NULL DEFAULT 'QUEUED',
    "totalRequested" INTEGER NOT NULL DEFAULT 0,
    "totalAllocated" INTEGER NOT NULL DEFAULT 0,
    "totalWaitlisted" INTEGER NOT NULL DEFAULT 0,
    "totalUnallocated" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AllocationRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeatAllocation" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "centreId" TEXT,
    "shiftId" TEXT,
    "roomCode" TEXT,
    "seatNumber" TEXT,
    "assignedGroundFloor" BOOLEAN NOT NULL DEFAULT false,
    "assignedScribeRoom" BOOLEAN NOT NULL DEFAULT false,
    "preferenceRankUsed" INTEGER,
    "status" "SeatAllocationStatus" NOT NULL DEFAULT 'PENDING',
    "failureReason" TEXT,
    "reallocationReason" TEXT,
    "allocatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "releasedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SeatAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdmitCard" (
    "id" TEXT NOT NULL,
    "allocationId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "admitCardNumber" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "qrToken" TEXT NOT NULL,
    "qrVerifiedAt" TIMESTAMP(3),
    "status" "AdmitCardStatus" NOT NULL DEFAULT 'PENDING',
    "photoVersion" INTEGER NOT NULL DEFAULT 1,
    "generationError" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "generatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmitCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdmitCardRevision" (
    "id" TEXT NOT NULL,
    "admitCardId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "storageBucket" TEXT NOT NULL,
    "storageObjectKey" TEXT NOT NULL,
    "checksumSha256" TEXT NOT NULL,
    "photoVersion" INTEGER NOT NULL DEFAULT 1,
    "qrToken" TEXT NOT NULL,
    "status" "AdmitCardStatus" NOT NULL DEFAULT 'GENERATED',
    "changeReason" TEXT,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdmitCardRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdmitCardBatchJob" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "allocationRunId" TEXT NOT NULL,
    "batchSize" INTEGER NOT NULL DEFAULT 500,
    "lastCheckpointCandidateId" TEXT,
    "totalQueued" INTEGER NOT NULL DEFAULT 0,
    "totalGenerated" INTEGER NOT NULL DEFAULT 0,
    "totalFailed" INTEGER NOT NULL DEFAULT 0,
    "status" "BatchJobStatus" NOT NULL DEFAULT 'QUEUED',
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmitCardBatchJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdmitCardJobItem" (
    "id" TEXT NOT NULL,
    "batchJobId" TEXT,
    "allocationId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "cardVersion" INTEGER NOT NULL DEFAULT 1,
    "priority" "AdmitCardJobPriority" NOT NULL DEFAULT 'NORMAL',
    "status" "AdmitCardStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmitCardJobItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanBatch" (
    "id" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "shiftCode" TEXT NOT NULL,
    "batchFingerprint" TEXT NOT NULL,
    "expectedSheets" INTEGER NOT NULL,
    "uploadedChunks" INTEGER NOT NULL DEFAULT 0,
    "totalChunks" INTEGER NOT NULL,
    "status" "ScanBatchStatus" NOT NULL DEFAULT 'UPLOADING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "ScanBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanUploadChunk" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "checksumSha256" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScanUploadChunk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnswerSheet" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "examCycleCode" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "bookletSeries" TEXT NOT NULL,
    "storageBucket" TEXT NOT NULL,
    "storageObjectKey" TEXT NOT NULL,
    "checksumSha256" TEXT NOT NULL,
    "status" "AnswerSheetStatus" NOT NULL DEFAULT 'UPLOADED',
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receivedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnswerSheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanReview" (
    "id" TEXT NOT NULL,
    "answerSheetId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "issueCode" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "notes" TEXT,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScanReview_pkey" PRIMARY KEY ("id")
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
CREATE UNIQUE INDEX "District_code_key" ON "District"("code");

-- CreateIndex
CREATE INDEX "District_state_isActive_idx" ON "District"("state", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ExaminationCentre_centreCode_key" ON "ExaminationCentre"("centreCode");

-- CreateIndex
CREATE INDEX "ExaminationCentre_districtId_isActive_idx" ON "ExaminationCentre"("districtId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ExamShift_shiftCode_key" ON "ExamShift"("shiftCode");

-- CreateIndex
CREATE INDEX "ExamShift_examCycleCode_isActive_idx" ON "ExamShift"("examCycleCode", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ExamShift_examCycleCode_examDate_shiftNumber_key" ON "ExamShift"("examCycleCode", "examDate", "shiftNumber");

-- CreateIndex
CREATE INDEX "CentreCapacity_shiftId_idx" ON "CentreCapacity"("shiftId");

-- CreateIndex
CREATE UNIQUE INDEX "CentreCapacity_centreId_shiftId_key" ON "CentreCapacity"("centreId", "shiftId");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateAccessibilityRequirement_applicationId_key" ON "CandidateAccessibilityRequirement"("applicationId");

-- CreateIndex
CREATE INDEX "CandidateAccessibilityRequirement_examCycleCode_isEligible__idx" ON "CandidateAccessibilityRequirement"("examCycleCode", "isEligible", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateAccessibilityRequirement_examCycleCode_candidateId_key" ON "CandidateAccessibilityRequirement"("examCycleCode", "candidateId");

-- CreateIndex
CREATE INDEX "AllocationRun_examCycleCode_status_idx" ON "AllocationRun"("examCycleCode", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AllocationRun_examCycleCode_runNumber_key" ON "AllocationRun"("examCycleCode", "runNumber");

-- CreateIndex
CREATE INDEX "SeatAllocation_examCycleCode_applicationId_idx" ON "SeatAllocation"("examCycleCode", "applicationId");

-- CreateIndex
CREATE INDEX "SeatAllocation_examCycleCode_candidateId_idx" ON "SeatAllocation"("examCycleCode", "candidateId");

-- CreateIndex
CREATE INDEX "SeatAllocation_centreId_shiftId_status_idx" ON "SeatAllocation"("centreId", "shiftId", "status");

-- CreateIndex
CREATE INDEX "SeatAllocation_status_idx" ON "SeatAllocation"("status");

-- CreateIndex
CREATE UNIQUE INDEX "SeatAllocation_centreId_shiftId_seatNumber_key" ON "SeatAllocation"("centreId", "shiftId", "seatNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCard_admitCardNumber_key" ON "AdmitCard"("admitCardNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCard_rollNumber_key" ON "AdmitCard"("rollNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCard_qrToken_key" ON "AdmitCard"("qrToken");

-- CreateIndex
CREATE INDEX "AdmitCard_candidateId_status_idx" ON "AdmitCard"("candidateId", "status");

-- CreateIndex
CREATE INDEX "AdmitCard_status_idx" ON "AdmitCard"("status");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCard_allocationId_currentVersion_key" ON "AdmitCard"("allocationId", "currentVersion");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCardRevision_storageObjectKey_key" ON "AdmitCardRevision"("storageObjectKey");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCardRevision_qrToken_key" ON "AdmitCardRevision"("qrToken");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCardRevision_admitCardId_version_key" ON "AdmitCardRevision"("admitCardId", "version");

-- CreateIndex
CREATE INDEX "AdmitCardBatchJob_examCycleCode_status_idx" ON "AdmitCardBatchJob"("examCycleCode", "status");

-- CreateIndex
CREATE INDEX "AdmitCardJobItem_status_priority_createdAt_idx" ON "AdmitCardJobItem"("status", "priority", "createdAt");

-- CreateIndex
CREATE INDEX "AdmitCardJobItem_candidateId_idx" ON "AdmitCardJobItem"("candidateId");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCardJobItem_allocationId_cardVersion_key" ON "AdmitCardJobItem"("allocationId", "cardVersion");

-- CreateIndex
CREATE UNIQUE INDEX "ScanBatch_batchFingerprint_key" ON "ScanBatch"("batchFingerprint");

-- CreateIndex
CREATE INDEX "ScanBatch_examCycleCode_centreId_status_idx" ON "ScanBatch"("examCycleCode", "centreId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ScanUploadChunk_objectKey_key" ON "ScanUploadChunk"("objectKey");

-- CreateIndex
CREATE UNIQUE INDEX "ScanUploadChunk_batchId_chunkIndex_key" ON "ScanUploadChunk"("batchId", "chunkIndex");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerSheet_storageObjectKey_key" ON "AnswerSheet"("storageObjectKey");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerSheet_checksumSha256_key" ON "AnswerSheet"("checksumSha256");

-- CreateIndex
CREATE INDEX "AnswerSheet_examCycleCode_rollNumber_idx" ON "AnswerSheet"("examCycleCode", "rollNumber");

-- CreateIndex
CREATE INDEX "AnswerSheet_status_idx" ON "AnswerSheet"("status");

-- CreateIndex
CREATE INDEX "ScanReview_answerSheetId_idx" ON "ScanReview"("answerSheetId");

-- CreateIndex
CREATE UNIQUE INDEX "OutboxEvent_eventId_key" ON "OutboxEvent"("eventId");

-- CreateIndex
CREATE INDEX "OutboxEvent_status_nextAttemptAt_idx" ON "OutboxEvent"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "InboxEvent_processedAt_idx" ON "InboxEvent"("processedAt");

-- CreateIndex
CREATE UNIQUE INDEX "InboxEvent_eventId_consumerName_key" ON "InboxEvent"("eventId", "consumerName");

-- AddForeignKey
ALTER TABLE "ExaminationCentre" ADD CONSTRAINT "ExaminationCentre_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CentreCapacity" ADD CONSTRAINT "CentreCapacity_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "ExaminationCentre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CentreCapacity" ADD CONSTRAINT "CentreCapacity_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "ExamShift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeatAllocation" ADD CONSTRAINT "SeatAllocation_runId_fkey" FOREIGN KEY ("runId") REFERENCES "AllocationRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeatAllocation" ADD CONSTRAINT "SeatAllocation_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "ExaminationCentre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeatAllocation" ADD CONSTRAINT "SeatAllocation_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "ExamShift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdmitCard" ADD CONSTRAINT "AdmitCard_allocationId_fkey" FOREIGN KEY ("allocationId") REFERENCES "SeatAllocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdmitCardRevision" ADD CONSTRAINT "AdmitCardRevision_admitCardId_fkey" FOREIGN KEY ("admitCardId") REFERENCES "AdmitCard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdmitCardJobItem" ADD CONSTRAINT "AdmitCardJobItem_batchJobId_fkey" FOREIGN KEY ("batchJobId") REFERENCES "AdmitCardBatchJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanBatch" ADD CONSTRAINT "ScanBatch_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "ExaminationCentre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanUploadChunk" ADD CONSTRAINT "ScanUploadChunk_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "ScanBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerSheet" ADD CONSTRAINT "AnswerSheet_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "ScanBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanReview" ADD CONSTRAINT "ScanReview_answerSheetId_fkey" FOREIGN KEY ("answerSheetId") REFERENCES "AnswerSheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- =============================================================================
-- PARIKSHAHUB Phase 3 Critical PostgreSQL Integrity Constraints
-- =============================================================================

-- Guarantee centre capacity can NEVER be exceeded at the database level
ALTER TABLE "CentreCapacity"
  ADD CONSTRAINT "chk_centre_capacity_bounds_p3"
  CHECK (
    "totalSeats" >= 0
    AND "allocatedSeats" >= 0
    AND "allocatedSeats" <= "totalSeats"
    AND "accessibleSeats" >= 0
    AND "allocatedAccessibleSeats" >= 0
    AND "allocatedAccessibleSeats" <= "accessibleSeats"
    AND "scribeSeats" >= 0
    AND "allocatedScribeSeats" >= 0
    AND "allocatedScribeSeats" <= "scribeSeats"
  );

-- Guarantee a candidate can NEVER hold multiple active (ALLOCATED) seat allocations
-- in the same examination cycle. Historical REALLOCATED / CANCELLED rows are preserved.
CREATE UNIQUE INDEX IF NOT EXISTS "seat_alloc_one_active_per_candidate"
  ON "SeatAllocation" ("examCycleCode", "candidateId")
  WHERE "status" = 'ALLOCATED';

-- Guarantee at most one active (GENERATED) admit card per allocation at any time.
CREATE UNIQUE INDEX IF NOT EXISTS "admit_card_one_active_per_allocation"
  ON "AdmitCard" ("allocationId")
  WHERE "status" = 'GENERATED';
