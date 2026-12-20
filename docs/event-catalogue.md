# Event catalogue

The canonical event type and routing-key maps live in `packages/shared/src/events.ts`. Event envelope fields are `eventId`, `eventType`, `eventVersion`, `occurredAt`, `correlationId`, `aggregateId` and `payload`. All current event versions default to 1. Consumers should deduplicate on eventId and use service inbox persistence. Existing workers currently use in-memory inboxes, so restart-safe idempotency is incomplete. Phase 6/7 event names exist in the catalog; complete producers/consumers are not all wired.
