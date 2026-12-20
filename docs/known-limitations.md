# Known limitations

- No full-stack Docker image/compose startup; compose only starts infrastructure.
- Authentication uses optional trusted identity headers, not end-user JWT/session validation.
- Existing workers use in-memory inbox sets and log-only handlers.
- RabbitMQ retry timers are process-local.
- Phase 6 provider adapters, durable processing, callbacks and department API delivery are not complete; simulator results are not real delivery.
- Phase 7 attachments, feedback, admin category/SLA management, notification events and frontend are incomplete.
- Redis usage is not universal; no load tests or production deployment have been verified.
- No 900k/30-minute or other assessment-scale performance claim is supported by measurements.
