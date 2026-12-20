# Architecture decisions

- TypeScript/npm workspaces share event, auth, error and infrastructure contracts.
- PostgreSQL is intended for transactional service-owned records.
- RabbitMQ provides durable event transport and dead-letter topology; current worker inbox state is in memory and must be upgraded before production.
- Redis is available for caching/rate limiting but use is not consistently wired.
- MinIO stores PDFs/attachments outside PostgreSQL. Presigned attachment access is not implemented for support tickets.
