# Final project audit

Audit date: 20 December 2026. This audit reflects repository inspection before Phase 8 integration changes. Several new Phase 6/7 service files were still under active construction and are listed as foundations where no runtime data path exists.

| Area | Current status | Missing functionality | Priority |
|---|---|---|---|
| Frontend | React/Vite/TypeScript/Tailwind app with registration, allocation, scanning, answer-key and health screens; Phase 6 added dashboard stubs | Most Phase 1–5 console routes remain previews; no complete live candidate journey; helpdesk UI absent | High |
| Application service | Express APIs, Prisma schema, transactions, payment idempotency and outbox model | Authentication is gateway-header scaffolding; production gateway callbacks/database configuration needed | Critical |
| Exam operations | Allocation/admit-card APIs and MinIO PDF storage; tests for current workflows | Worker consumers only log events; allocation and card workflows are not fully connected to durable jobs | High |
| Evaluation service | Answer key, scoring, scanning, review and result domain/test surfaces | Result publication/fan-out, production persistence/integration and worker job handlers remain incomplete | High |
| Workers | RabbitMQ consumer scaffolds with graceful close and retry wrapper | Inbox state in workers is in-memory; handlers log instead of performing DB-backed work; crash-safe idempotency absent | Critical |
| Notifications | New schema, signature/state helpers, event catalog and UI foundation | No durable route/worker flow, provider integrations, callbacks persistence, or load measurements | Critical |
| Helpdesk | New support-service schema/API foundation underway | Migrations, durable events, attachment storage, feedback/category/SLA admin APIs and UI are incomplete | High |
| Infrastructure | Compose defines PostgreSQL, Redis, RabbitMQ and MinIO with persistent volumes and health checks | Compose starts infrastructure only, not app services/workers; no Dockerfile or one-command full stack; no migration automation | High |
| Tests | Vitest/Supertest suites cover shared, application, exam-ops and evaluation foundations | No complete invariant suite, end-to-end journey, load tests, or durable worker recovery tests | Critical |

## Integration constraints

- Service database ownership is separate, but no cross-service API gateway is present.
- Auth middleware accepts structured identity headers only when `ALLOW_GATEWAY_AUTH_HEADERS=true`; it does not validate JWTs itself.
- Existing worker inboxes use process-local `Set`s and lose deduplication state on restart.
- Shared RabbitMQ retry currently schedules a `setTimeout` in the consumer process, which does not provide durable delayed retry across restart.
- PostgreSQL, RabbitMQ and MinIO were not confirmed running during this audit.
- The root README still describes Phase 1 readiness and needs a full factual rewrite.

## Priority order

1. Keep all additions honest and buildable; validate database schemas and generated clients.
2. Preserve existing regression tests while adding support and Phase 6 surfaces.
3. Document nonfunctional integrations and test evidence accurately.
4. Treat load and deployment claims as unverified until exercised against configured infrastructure.
