# Admit Card Generation & QR Verification

Implementation: [admit-card-pdf.ts](../packages/shared/src/admit-card-pdf.ts), [processor.ts](../workers/allocation-worker/src/processor.ts), [allocation-admit-card.service.ts](../services/exam-operations-service/src/services/allocation-admit-card.service.ts)

## PDF Generation & Private Storage
- Generated via `pdfkit` + `qrcode` with ParikshaHub branding, candidate & centre details, shift timings, reporting time, instructions, revision badge (`REV v1`, `REV v2`), and embedded QR verification code.
- Binary PDFs are stored strictly in private MinIO buckets (`admit-cards`), never in PostgreSQL.
- PostgreSQL persists metadata (`admitCardNumber`, `rollNumber`, `storageObjectKey`, `checksumSha256`, `currentVersion`, `photoVersion`, `qrToken`, `status`, `generatedAt`).

## Priority Queueing & Crash Recovery
- Individual reissues enter `exam-ops.admit-card.reissue.high-priority` (`HIGH_PRIORITY_REISSUE`) and always execute ahead of bulk `NORMAL` jobs in `exam-ops.admit-card.jobs`.
- Bulk generation processes configurable chunks (`batchSize`), persists checkpoints (`lastCheckpointCandidateId`), retries transient failures with exponential backoff, and skips already-`GENERATED` `(allocationId, cardVersion)` records on restart.

## Reissue & Public QR Verification
- When a candidate's photo or allocation changes, the previous card is immediately marked `REPLACED` (audit trail preserved) and a new revision (`v+1`) is generated with a fresh HMAC-signed opaque QR token.
- `GET /api/admit-cards/verify/:token` returns **only** safe verification info (`valid`, `status`, `candidateNameMasked`, `admitCardNumber`, `examDate`, `shift`, `centreName`, `cardRevision`). Photos, phone numbers, email addresses, and internal storage paths are never exposed.
- Replaced or revoked cards always return `{ valid: false }`.

## Known Limitations & Trade-offs
- Candidate photo image bytes are represented as verified MinIO metadata (`Photo vN`) inside the generated PDF until live MinIO binary streaming is attached to the worker.
- Production PostgreSQL migrations, live RabbitMQ brokers, and MinIO bucket calls require Docker Desktop or local service installations.
