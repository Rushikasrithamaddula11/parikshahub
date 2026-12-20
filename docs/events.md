# Event-Driven Architecture (RabbitMQ + Outbox/Inbox)

Implementation: [events.ts](../packages/shared/src/events.ts), [rabbitmq.ts](../packages/shared/src/rabbitmq.ts), [outbox.ts](../packages/shared/src/outbox.ts)

## Canonical Event Envelope
Every domain event published on `parikshahub.events` (durable topic exchange) conforms to the Zod-validated envelope:

```json
{
  "eventId": "uuid",
  "eventType": "PaymentConfirmed",
  "eventVersion": 1,
  "occurredAt": "2026-12-20T06:00:00.000Z",
  "correlationId": "request-or-flow-id",
  "aggregateId": "payment-uuid",
  "payload": {}
}
```

## All 17 Domain Events
| Event Type | Routing Key | Producer | Primary Consumers |
| --- | --- | --- | --- |
| `CandidateRegistered` | `application.candidate.registered` | `application-service` | Audit / analytics |
| `ApplicationSubmitted` | `application.submitted` | `application-service` | Audit / analytics |
| `PaymentInitiated` | `application.payment.initiated` | `application-service` | Audit / reconciliation |
| `PaymentConfirmed` | `application.payment.confirmed` | `application-service` | Audit / notifications |
| `PaymentFailed` | `application.payment.failed` | `application-service` | Notifications |
| `ApplicationApproved` | `application.approved` | `application-service` | `exam-operations-service` |
| `AllocationRequested` | `exam_ops.allocation.requested` | `exam-operations-service` | `allocation-worker` |
| `AllocationCompleted` | `exam_ops.allocation.completed` | `allocation-worker` | `exam-operations-service` |
| `AdmitCardGenerationRequested` | `exam_ops.admit_card.generation_requested` | `exam-operations-service` | `allocation-worker` |
| `AdmitCardGenerated` | `exam_ops.admit_card.generated` | `allocation-worker` | Notifications |
| `AnswerSheetUploaded` | `exam_ops.answer_sheet.uploaded` | `exam-operations-service` | `scanning-scoring-worker` |
| `AnswerSheetReceived` | `evaluation.answer_sheet.received` | `exam-operations-service` | `evaluation-service` |
| `ScoringRequested` | `evaluation.scoring.requested` | `evaluation-service` | `scanning-scoring-worker` |
| `SheetScored` | `evaluation.sheet.scored` | `scanning-scoring-worker` | `evaluation-service` |
| `AnswerKeyRevised` | `evaluation.answer_key.revised` | `evaluation-service` | `evaluation-service` |
| `ResultRecalculationRequested` | `evaluation.result.recalculation_requested` | `evaluation-service` | `scanning-scoring-worker` |
| `ResultPublished` | `evaluation.result.published` | `evaluation-service` | Public portal / notifications |

## Reliability Patterns
1. **Transactional Outbox:** Business writes and `OutboxEvent` inserts execute inside a single PostgreSQL `$transaction`. `relayOutboxBatch()` publishes pending rows with exponential backoff retries.
2. **Idempotent Consumer Inbox:** Every consumer checks `InboxEvent(eventId, consumerName)` before running its handler and marks processed inside the same lifecycle. Duplicate deliveries are ACKed safely without re-execution.
3. **Retry with Backoff + Dead-Letter Queue:** Failed messages retry with `baseRetryDelayMs * 2^attempt` via `x-retry-count` header. Invalid JSON or retry-exhausted messages are NACKed (`requeue: false`) to `parikshahub.dlx` → `parikshahub.dead-letter`.
4. **Redis Role:** Used strictly for short-lived caching and temporary coordination locks (`SET NX PX`), never as a permanent source of truth.
