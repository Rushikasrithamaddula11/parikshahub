# Helpdesk architecture

Support service owns tickets, messages, assignment/status history, escalations, categories, SLA configuration, feedback and audit rows in its PostgreSQL database. Candidate IDs are taken from the authenticated principal, not request payload. Candidate ticket access is owner-scoped and support agents are scoped to assigned tickets/unassigned queue. Staff admin can assign/escalate. Cross-service payment/admit-card/result data is not modified by support.
