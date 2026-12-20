# Notification reliability

Delivery states: QUEUED → SENT → DELIVERED, or SENT → UNKNOWN when a receipt deadline expires. Provider failure can enter FAILED, then a delayed retry; exhausted attempts end at EXHAUSTED. DELIVERED is terminal, so late failure callbacks cannot regress it. Retry delay is exponential with 50–100% jitter. Queue persistence, transactionally coupled outbox/inbox processing, worker health and reconciliation loops require the production worker/database wiring before launch. No 30-minute throughput claim is made.
