# Scanning & Scoring Worker (Phase 4)

Implementation: [worker.ts](../workers/scanning-scoring-worker/src/worker.ts), [processor.ts](../workers/scanning-scoring-worker/src/processor.ts), [ocr-adapter.ts](../workers/scanning-scoring-worker/src/ocr-adapter.ts)

## OCR Adapter Boundary
`DeterministicMockOcrAdapter` is explicitly separated behind the `OcrAdapter` interface and marked `isProductionOcr = false`. It is intended strictly for local development and automated testing — not production OCR.

## Manual Review Routing
Sheets encountering any of the following conditions are automatically queued for manual review via `AnswerSheetReviewRequired`:
- `CORRUPTED_IMAGE`
- `MISSING_CANDIDATE_ID`
- `AMBIGUOUS_OCR_OUTPUT` (confidence < 85%)
- `INVALID_QUESTION_COUNT`

## Crash & Restart Recovery
Both `processScannedSheetsBatch` and `processScoringBatch` check persisted idempotency keys (`answerSheetId` for scanning, `(answerSheetId, answerKeyVersionId)` for scoring). After a crash/restart, completed sheets are skipped and remaining sheets finish without duplicates or gaps.
