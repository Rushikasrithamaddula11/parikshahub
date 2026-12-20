# Audit management

Ticket creation, message, assignment, escalation, status and reopen operations write audit rows in the same database transaction where implemented. There is no API to mutate audit records; system/database administrators remain capable of database-level changes. Audit filtering currently supports entityId and pagination limit only.
