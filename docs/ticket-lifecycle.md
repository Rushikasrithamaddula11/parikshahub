# Ticket lifecycle

Allowed transitions are implemented in `services/support-service/src/lifecycle.ts`. Resolution requires a reason; candidates may reopen RESOLVED tickets within `SUPPORT_REOPEN_DAYS` (default 14). Every service status update writes status history and audit data transactionally. CLOSED tickets are terminal.
