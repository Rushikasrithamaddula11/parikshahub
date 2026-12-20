# SMS provider integration

Set `SMS_PROVIDER` and provider credentials in the deployment environment. The development adapter is a deterministic simulator. A provider adapter must report accepted submissions as SENT, process authenticated receipts idempotently, and never infer delivery from API acceptance. Store provider IDs and redact recipient data in logs. Unknown submissions require provider lookup/receipt reconciliation before a resend; fallback to another consented channel is safer than blind SMS resend. Throughput is provider-limited and has not been benchmarked.
