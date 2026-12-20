# Department integration

Department and delivery schemas support endpoint, public key, attempt history, idempotency and acknowledgements. Department endpoints must use TLS, department-scoped credentials, signed requests, timestamps and payload versions. Outages should leave deliveries pending and retry with backoff; permanently failing deliveries need an operator-visible DLQ and audited retry. Current HTTP routes are not wired to database persistence, so this contract is not production-ready.
