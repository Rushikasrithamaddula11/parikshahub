# Phase 3 Test & Scenario Execution Results

**Executed:** 2026-12-20  
**Environment:** Node.js `v18.20.8`, npm `9.9.4` (Docker / PostgreSQL / Redis / RabbitMQ / MinIO are not installed on this workstation; live DB migration execution is documented below).

## Build & Typecheck
- `npm run build`: **PASSED** (all 7 workspaces; `apps/web` built `dist/assets/index-CroDmufi.js` `276.03 kB` / `gzip: 79.28 kB`).
- `npm run typecheck`: **PASSED** (strict TypeScript across all 7 workspaces).
- `prisma validate` & `prisma generate` (`exam-operations-service`): **PASSED**.

## Automated Test Suite (`npm test` — Vitest + Supertest)
- **Result:** `7 passed (7)` test files, `29 passed (29)` tests (`4.48s`).
  - `packages/shared/tests/shared.test.ts` — **7 passed** (includes all 20 canonical events, outbox relay, inbox deduplication, scoring/normalisation/tie-breaking, MinIO upload rules)
  - `services/application-service/tests/health.test.ts` — **4 passed**
  - `services/application-service/tests/application-phase2.test.ts` — **6 passed**
  - `services/exam-operations-service/tests/health.test.ts` — **2 passed**
  - `services/exam-operations-service/tests/phase3-allocation-admit-cards.test.ts` — **6 passed** (covering all 16 required Phase 3 scenarios)
  - `services/evaluation-service/tests/health.test.ts` — **2 passed**
  - `services/evaluation-service/tests/scoring-preview.test.ts` — **2 passed**

## Phase 3 Scenario Runner (`npm run scenario:phase3`)
```json
{
  "status": "PASSED",
  "summary": {
    "scenarioA": {
      "candidates": 60,
      "allocated": 60,
      "snapshotHash": "a5575d533aeb",
      "deterministicMatch": true
    },
    "scenarioB": {
      "totalCards": 12,
      "firstPassProcessed": 6,
      "resumeSkippedDuplicates": 6,
      "resumeGenerated": 6,
      "finalArtifactCount": 13
    },
    "scenarioC": {
      "reissuedCandidateId": "CAND-00001",
      "prioritizedFirst": true,
      "oldPhotoVersion": 1,
      "newPhotoVersion": 2,
      "qrTokenRotated": true
    }
  }
}
```
*(Note: `finalArtifactCount` is `13` after Scenario C adds `v2` for `CAND-00001` alongside the `12` `v1` artifacts preserved for audit.)*

## Not Executed (Infrastructure Prerequisite)
- Live PostgreSQL `prisma migrate deploy`, live Redis ping, live RabbitMQ broker consumption, and live MinIO bucket writes were **not executed** because Docker, PostgreSQL (`psql`), Redis, RabbitMQ, and MinIO are not installed locally. All SQL migration files (`20261220000002_phase3_allocation_admit_cards/migration.sql`) are validated and ready to apply once Docker Desktop is installed.
