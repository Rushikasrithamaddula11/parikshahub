# PARIKSHAHUB architecture

PARIKSHAHUB is a TypeScript npm workspaces monorepo. Service ownership is separated into application/payment, exam operations, evaluation, notification/department and candidate support. PostgreSQL is the system of record per service; RabbitMQ is the asynchronous event transport; Redis is available for cache/rate limit use; MinIO is S3-compatible object storage.

```mermaid
flowchart LR
 C[Candidate portal] --> A[Application service]
 C --> E[Exam operations API]
 C --> V[Evaluation API]
 C --> H[Support service]
 A --> Q[RabbitMQ]
 E --> Q
 V --> Q
 N[Notification service] --> Q
 W[Allocation and scanning workers] --> Q
 A --> PA[(Application DB)]
 E --> PE[(Exam operations DB)]
 V --> PV[(Evaluation DB)]
 N --> PN[(Notification DB)]
 H --> PH[(Support DB)]
 E --> O[MinIO]
```

Support/notification production event processing and UI connectivity remain incomplete; this diagram describes ownership and available components, not complete live journeys.
