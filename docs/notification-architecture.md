# Notification architecture

Phase 6 adds a notification-service boundary and versioned shared events. It owns delivery, callback, template, department and selection records in a dedicated database. Result publication currently exists as an evaluation event, but no Phase 5 result-to-candidate fan-out service exists; this service therefore provides the Phase 6 primitives without claiming the 900,000 candidate flow is wired.

Channel adapters must persist a delivery attempt before publishing success. Provider submission is SENT, never DELIVERED. Callback evidence is required for DELIVERED. The database unique constraint `(notificationId, channel)` plus an idempotency key prevents repeated revision/channel sends.

The development provider returns `SIMULATOR` metadata and makes no claim of real-world delivery. SMS, WhatsApp and email production integrations require provider-specific adapters, credentials, rate limits and callback verification. RabbitMQ is the platform bus; the shared event envelope remains eventId, eventType, eventVersion, occurredAt, correlationId, aggregateId and payload.
