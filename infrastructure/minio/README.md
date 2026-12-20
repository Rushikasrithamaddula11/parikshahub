# MinIO Object Storage Setup

PARIKSHAHUB uses three private S3-compatible buckets in MinIO:

| Bucket | Owner Service / Worker | Purpose |
| --- | --- | --- |
| `admit-cards` | `exam-operations-service` / `allocation-worker` | Generated PDF admit cards & SHA-256 integrity records |
| `answer-sheets` | `exam-operations-service` / `scanning-scoring-worker` | Uploaded scanned OMR / answer sheet artifacts |
| `result-pdfs` | `evaluation-service` | Signed published result gazettes and candidate scorecards |

## Provisioning (Phase 2)

Once Docker and MinIO are running, create the buckets using the MinIO Console (`http://localhost:9001`) or the `mc` CLI:

```bash
mc alias set local http://localhost:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"
mc mb --ignore-existing local/admit-cards
mc mb --ignore-existing local/answer-sheets
mc mb --ignore-existing local/result-pdfs
```

Keep all buckets **private** and serve downloads exclusively via short-lived pre-signed URLs issued by the owning service.
