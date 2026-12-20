# Answer Sheet Ingestion (Phase 4)

The Scanning Hub upload protocol handles poor connectivity, interrupted transfers, duplicate batches, and duplicate image files (~200,000 scanned sheets/night).

## Endpoints
- `POST /api/scanning/batches` — Registers a batch (`externalBatchId`, `sourceAgency`, `totalFiles`, `batchChecksum`, `totalChunks`). Duplicate `externalBatchId` or `batchChecksum` returns `{ duplicate: true }` without creating new sheets.
- `POST /api/scanning/batches/:batchId/chunks` — Idempotent chunk upload with MIME/size validation (`image/jpeg`, `image/png`, `image/tiff`, `application/pdf`, max 25 MB). Duplicate `fileChecksum` entries are skipped safely.
- `GET /api/scanning/batches/:batchId/status` — Lists `receivedChunks`, `missingChunks`, and `readyToComplete`.
- `POST /api/scanning/batches/:batchId/resume` — Safe entry point for resuming interrupted uploads from missing chunks only.
- `POST /api/scanning/batches/:batchId/complete` — Refuses completion (`409 Conflict`) until all expected chunks and files are received.

## Storage Rule
Image binaries are stored strictly in private MinIO bucket `answer-sheets`; PostgreSQL persists metadata, checksums, and processing state only.
