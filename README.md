# PARIKSHAHUB

Government examination management platform for the Algohire Technologies full stack assessment. This repository contains an evolving TypeScript monorepo. The status below distinguishes implemented foundation from verified end-to-end behavior.

## Status

Application, exam operations and evaluation APIs have Phase 1–5 domain surfaces and tests. Allocation/scanning workers contain RabbitMQ consumer scaffolds, but key handlers are log-only and their inbox deduplication is process-local. Phase 6 notification and Phase 7 support schemas/APIs are partial. Full candidate journey, production authentication, durable notification/department processing, load readiness and deployment are not verified.

## Stack and layout

- React, Vite, TypeScript and Tailwind: `apps/web`
- Express services: `services/application-service`, `exam-operations-service`, `evaluation-service`, `notification-service`, `support-service`
- Workers: `workers/allocation-worker`, `workers/scanning-scoring-worker`
- Shared contracts and RabbitMQ helpers: `packages/shared`
- PostgreSQL, Redis, RabbitMQ and MinIO infrastructure: `infrastructure/docker-compose.yml`

Each service owns its database. Cross-service database access is not intended.

## Prerequisites

Node.js 18.18+, npm 9+, and Docker Desktop for local infrastructure. Copy `.env.example` to `.env`, replace bootstrap credentials, and set per-service `DATABASE_URL` in each service environment file. Do not use the sample values outside local development.

## Run locally

Infrastructure only:

```powershell
npm run infra:up
npm run infra:down
```

Start the frontend and backend services in separate terminals:

```powershell
npm run dev:web
npm run dev:application
npm run dev:exam-ops
npm run dev:evaluation
npm run dev:notifications
npm run dev:support
```

Workers:

```powershell
npm run dev:allocation-worker
npm run dev:scanning-worker
```

The compose file does not build or start application services or workers. No one-command full-stack container startup is currently available.

## Build and test

```powershell
npm run build
npm run typecheck
npm run test
npm run scenarios
```

Phase 6 and 7 scenario commands exercise helper-level behavior, not full infrastructure workflows. PostgreSQL migrations must be run against the intended service database after reviewing the target URL. Example:

```powershell
npm --workspace=@parikshahub/support-service run prisma:generate
npm --workspace=@parikshahub/support-service exec prisma -- migrate deploy
```

## Authentication

The shared auth middleware supports trusted gateway identity headers only when `ALLOW_GATEWAY_AUTH_HEADERS=true`. It does not verify JWTs or sessions. Never expose a service that trusts these headers directly to an untrusted network. Production authentication remains a deployment prerequisite.

## API and architecture docs

- [API documentation](docs/api-documentation.md)
- [Event catalogue](docs/event-catalogue.md)
- [Architecture](docs/architecture.md)
- [Operations runbook](docs/operations-runbook.md)
- [Final audit](docs/final-audit.md)
- [Security review](docs/security-review.md)
- [Known limitations](docs/known-limitations.md)
- [Final test report](docs/final-test-report.md)

Service health endpoints are available at each service's configured port. The web dashboard includes sample presentation content on some screens; it must not be treated as live operational data.

## Performance, deployment and demo

No load tests or production deployment have been verified. There are no fabricated performance figures, hosted URLs, screenshots or demo credentials in this repository. See the audit and limitations docs before submission. A production deployment requires verified authentication, persistent worker inbox/outbox handling, provider credentials, storage policies, monitoring, backups and full integration testing.

## Troubleshooting

- If Prisma reports a missing `DATABASE_URL`, configure it for that service before generate/migrate commands.
- If health reports dependencies unavailable, verify the relevant Docker container and service-specific URL.
- RabbitMQ consumers only start when `RABBITMQ_URL` is configured.
- Simulator provider responses are not real SMS, WhatsApp or email delivery.

