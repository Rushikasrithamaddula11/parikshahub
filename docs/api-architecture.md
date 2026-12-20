# API Architecture

All services follow consistent Express + TypeScript + Zod conventions:
- Correlation ID via `x-request-id` header (`requestIdMiddleware()`)
- Standardized response envelopes (`{ data, meta: { requestId, timestamp, pagination? } }`)
- Structured error payloads (`{ error: { code, message, details?, requestId } }`)
- Helmet security headers, strict CORS allowlist, JSON body size cap (`1mb`)
- Auth-ready principal parsing (`authContextMiddleware`) & RBAC middleware (`requireRoles`)

## Application & Payment Service (`:4001`)
OpenAPI 3.1 spec: `GET http://localhost:4001/api/docs/openapi.json`

| Method | Path | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/health`, `/health/live`, `/health/ready` | Live | Health & dependency configuration checks |
| `POST` | `/api/candidates` | Implemented | Register candidate + profile + `CandidateRegistered` outbox event |
| `GET` | `/api/candidates/:id` | Implemented | Masked candidate profile lookup (no raw email/phone exposure) |
| `PATCH` | `/api/candidates/:id` | Implemented | Update contact/profile fields |
| `POST` | `/api/applications` | Implemented | Submit application with 3 distinct districts, accessibility & optional waiver |
| `GET` | `/api/applications` | Implemented | Paginated & filterable list (`examCycleCode`, `status`, `candidateId`) |
| `GET` | `/api/applications/:id` | Implemented | Fetch full application details |
| `POST` | `/api/payments/initiate` | Implemented | Idempotent ₹500 payment initiation (blocks waived or already-paid applications) |
| `POST` | `/api/payments/webhook` | Implemented | Deduplicated gateway callback with amount check & late-callback protection |
| `GET` | `/api/payments/:id` | Implemented | Payment record + immutable `PaymentTransaction` history |
| `POST` | `/api/storage/presign-upload` | Implemented | Validated private MinIO presigned PUT URL (returns `503` if MinIO unconfigured) |

## Exam Operations Service (`:4002`)
OpenAPI 3.1 spec: `GET http://localhost:4002/api/docs/openapi.json`
Initial Zod-validated contract endpoints returning `501 CONTRACT_ONLY_PHASE_2` until Phase 3:
`GET /api/districts`, `GET /api/centres`, `GET /api/shifts`, `POST /api/allocations/runs`, `GET /api/admit-cards/:rollNumber`, `POST /api/scan-batches`.

## Evaluation & Results Service (`:4003`)
OpenAPI 3.1 spec: `GET http://localhost:4003/api/docs/openapi.json`
- `POST /api/scoring/preview` — Live stateless scoring engine preview (+1 correct, -0.25 wrong, 0 blank, +1 dropped, multi-correct).
- Contract endpoints (`501`): `GET /api/papers`, `GET /api/answer-keys`, `POST /api/objections`, `GET /api/results`.

## Object Storage Security (MinIO)
- Buckets (`candidate-photos`, `candidate-documents`, `admit-cards`, `answer-sheets`, `result-pdfs`) enforce private-only policy (`denyPublic`).
- Upload metadata is validated for MIME type and max file size before issuing 5-minute bounded presigned URLs.
- Unique object keys use `<category>/<YYYY-MM-DD>/<ownerId>/<uuid>.<ext>`.
