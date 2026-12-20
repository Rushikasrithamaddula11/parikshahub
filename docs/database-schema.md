# Database Schema Architecture

PARIKSHAHUB enforces strict **Database-per-Service** isolation across three PostgreSQL 16 databases managed via Prisma ORM. Cross-service SQL joins and foreign keys are prohibited; cross-service references (`candidateId`, `applicationId`, `answerSheetId`) are stored as opaque external IDs.

## Scale Target
- ~900,000 applicants
- 450 examination centres across 30 districts
- 3 shifts across 2 days
- ₹500 application fee (full fee waivers supported)
- ₹100 objection fee (with refund tracking)

## 1. Application & Payment Database (`parikshahub_application`)
Schema: [schema.prisma](../services/application-service/prisma/schema.prisma)  
Migration: [migration.sql](../services/application-service/prisma/migrations/20261220000001_phase2_init/migration.sql)

| Model | Purpose & Key Integrity Constraints |
| --- | --- |
| `Candidate` | Unique `registrationNo`, `email`, `phone` |
| `CandidateProfile` | 1:1 profile, `dateOfBirth` (`DATE`), `category`, indexed for merit/DOB queries |
| `CandidateDocument` | MinIO object metadata (`storageBucket`, unique `objectKey`, `checksumSha256`) |
| `Application` | Unique `applicationNo`, unique `(candidateId, examCycleCode)` prevents duplicate applications |
| `ApplicationPreference` | Unique `(applicationId, preferenceOrder)` & `(applicationId, districtCode)`, SQL `CHECK (preferenceOrder BETWEEN 1 AND 3)` |
| `AccessibilityRequirement` | 1:1 PwBD, ground-floor, scribe, extra-time requirements |
| `FeeWaiver` | 1:1 full ₹500 waiver tracking with authority/reason |
| `Payment` | Unique `idempotencyKey`, unique `gatewayOrderId`, unique `gatewayPaymentId`, **partial unique index `payment_one_success_per_application` (`WHERE status = 'SUCCEEDED'`)** |
| `PaymentTransaction` | Immutable append-only audit ledger per payment state transition |
| `PaymentWebhookEvent` | Unique `gatewayEventId` prevents duplicate callback processing |
| `OutboxEvent` | Transactional outbox guaranteeing atomic DB + event commits |
| `InboxEvent` | Consumer deduplication `(eventId, consumerName)` |

## 2. Exam Operations Database (`parikshahub_exam_ops`)
Schema: [schema.prisma](../services/exam-operations-service/prisma/schema.prisma)  
Migration: [migration.sql](../services/exam-operations-service/prisma/migrations/20261220000001_phase2_init/migration.sql)

| Model | Purpose & Key Integrity Constraints |
| --- | --- |
| `District` | Unique `code` (30 districts) |
| `ExaminationCentre` | Unique `centreCode`, accessibility flags (`hasGroundFloor`, `hasScribeRooms`) |
| `ExamShift` | Unique `shiftCode`, unique `(examCycleCode, examDate, shiftNumber)` |
| `CentreCapacity` | Shift-wise total, accessible, and scribe capacities with **SQL `CHECK` preventing `allocated > total`** |
| `AllocationRun` | Deterministic allocation seed, algorithm version, run telemetry |
| `SeatAllocation` | Unique `(centreId, shiftId, seatNumber)`, **partial unique index `seat_alloc_one_active_per_candidate` (`WHERE status IN ('ALLOCATED','CONFIRMED')`)** |
| `AdmitCard` | Unique `rollNumber`, unique `qrVerificationId`, current version pointer |
| `AdmitCardRevision` | Versioned PDF metadata & SHA-256 checksums in MinIO |
| `ScanBatch` | Unique `batchFingerprint` for duplicate batch detection |
| `ScanUploadChunk` | Resumable upload chunk metadata, unique `(batchId, chunkIndex)` |
| `AnswerSheet` | Unique `storageObjectKey` and `checksumSha256` |
| `ScanReview` | Manual QC review trail for flagged sheets |
| `OutboxEvent` / `InboxEvent` | Transactional messaging reliability |

## 3. Evaluation & Results Database (`parikshahub_evaluation`)
Schema: [schema.prisma](../services/evaluation-service/prisma/schema.prisma)  
Migration: [migration.sql](../services/evaluation-service/prisma/migrations/20261220000001_phase2_init/migration.sql)

| Model | Purpose & Key Integrity Constraints |
| --- | --- |
| `ExamPaper` / `ExamQuestion` | Shift-wise papers & question marking metadata (+1 / -0.25) |
| `AnswerKey` / `AnswerKeyVersion` | Versioned `DRAFT` → `PROVISIONAL` → `REVISED` → `FINAL` keys |
| `AcceptedAnswer` | Multiple rows per `(answerKeyVersionId, questionId)` enable multi-correct answers |
| `DroppedQuestion` | Marks dropped questions (+1 for every candidate) |
| `AnswerObjection` | Unique `(candidateId, answerKeyVersionId, questionId)` |
| `ObjectionPayment` | ₹100 (`10000` paise) fee, unique `idempotencyKey`, refund reference tracking |
| `ScoringJob` / `SheetScore` / `ScoreRevision` | Batch scoring & full score revision history |
| `NormalisationVersion` / `ShiftStatistics` | Shift mean/stdDev snapshots for formula `((raw - shiftMean)/shiftStdDev) * overallStdDev + overallMean` |
| `CandidateResult` | Normalised score rounded to 2dp, `wrongCount`, `candidateDob`, `rank >= 1` |
| `MeritList` / `ResultPublication` / `ResultRevision` | Versioned publication & audit history |
| `OutboxEvent` / `InboxEvent` | Transactional messaging reliability |
