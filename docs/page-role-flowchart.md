# PARIKSHAHUB — Page-by-Page & Role-by-Role Flowchart

This document maps all **7 roles**, their sidebar navigation, accessible pages, actions, and the end-to-end examination lifecycle.

## 1. Seven Roles
1. **Candidate** (`CANDIDATE`) — Registers, applies, pays fees, downloads admit card, views results, raises tickets.
2. **Helpdesk Agent** (`HELPDESK_AGENT`) — Handles candidate tickets, escalations, payment/admit-card support, SLA monitoring.
3. **Exam Controller** (`EXAM_CONTROLLER`) — Manages districts, centres, capacity, shifts, seat allocation & admit cards.
4. **Finance Administrator** (`FINANCE_ADMIN`) — Manages payments, waivers, reconciliation, objection fees & refunds.
5. **Evaluation Administrator** (`EVALUATION_ADMIN`) — Manages scanning, manual review, answer keys, scoring, normalisation, merit list & publication.
6. **System Administrator** (`SYSTEM_ADMIN`) — Manages users, roles, service health, workers, queues & audit logs.
7. **Department Officer** (`DEPARTMENT_OFFICER`) — Verifies selection notifications, candidate result authenticity & acknowledgements.

## 2. End-to-End Examination Process Flowchart

```mermaid
flowchart TD
  Start["Start"] --> Reg["Candidate Registration"]
  Reg --> App["Submit Application & 3 District Prefs"]
  App --> Waiver{"Waiver Eligible?"}
  Waiver -- Yes --> Approved["Application Approved"]
  Waiver -- No --> Pay["Pay Fee ₹500"]
  Pay --> PayOK{"Payment Confirmed?"}
  PayOK -- No --> Retry["Reconciliation / Retry"]
  Retry --> Pay
  PayOK -- Yes --> Approved
  Approved --> Alloc["Deterministic Seat Allocation"]
  Alloc --> SeatOK{"Seat Available?"}
  SeatOK -- No --> Waitlist["Waitlist / Unallocated"]
  SeatOK -- Yes --> Card["Admit Card Generation (PDF + QR)"]
  Card --> Exam["Exam Conducted"]
  Exam --> Scan["Answer Sheet Scanning & Chunked Upload"]
  Scan --> Valid{"Valid Scan?"}
  Valid -- No --> Review["Manual Review & Audited Correction"]
  Review --> KeyEval["Answer Key Evaluation"]
  Valid -- Yes --> KeyEval
  KeyEval --> Score["Exact Centimark Scoring (+1 / -0.25 / 0 / +1 dropped)"]
  Score --> Norm["Multi-Shift Z-Score Normalisation"]
  Norm --> Merit["Deterministic Merit List Generation"]
  Merit --> Pub["Scheduled Result Publication (IST)"]
  Pub --> Obj{"Objection / Revision?"}
  Obj -- Yes --> Rev["Result Revision (History Preserved)"]
  Rev --> Dept["Department Selection Verification"]
  Obj -- No --> Dept
  Dept --> Done["Selection Confirmed"]
```

## 3. Role-Based Navigation Diagram

```mermaid
flowchart LR
  Login["Login (7 Roles)"] --> Role{"Active Role"}
  Role --> C["Candidate"]
  Role --> H["Helpdesk Agent"]
  Role --> EC["Exam Controller"]
  Role --> F["Finance Admin"]
  Role --> EV["Evaluation Admin"]
  Role --> SA["System Admin"]
  Role --> D["Department Officer"]

  C --> C1["Dashboard, Register, Applications, Payments, Allocation, Admit Cards, Answer Keys, Objections, Results, Helpdesk, Notifications"]
  H --> H1["Dashboard, Helpdesk, Applications, Payments, Centres, Allocation, Admit Cards, Scanning, Answer Keys, Objections, Notifications"]
  EC --> EC1["Dashboard, Register, Applications, Centres, Allocation, Admit Cards, Scanning, Results, Helpdesk, Health"]
  F --> F1["Dashboard, Applications, Payments, Objections, Helpdesk, Notifications"]
  EV --> EV1["Dashboard, Scanning, Answer Keys, Objections, Scoring, Results, Helpdesk, Notifications, Departments, Health"]
  SA --> SA1["Full Platform Console + System Health & Role Management"]
  D --> D1["Dashboard, Results, Departments"]
```

## 4. Role Access Matrix

| Module | Candidate | Helpdesk | Exam Controller | Finance | Evaluation | System Admin | Department |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Candidate Registration | Own | — | Manage | — | — | Admin | — |
| Applications | Own | Read | Manage | Read | — | Admin | — |
| Payments & Waivers | Own | Read | — | Manage | — | Audit | — |
| Exam Centres | — | Read | Manage | — | — | Admin | — |
| Seat Allocation | Own | Read | Manage | — | — | Admin | — |
| Admit Cards & QR | Own | Support | Manage | — | — | Admin | — |
| Sheet Scanning & Review | — | Support | Read | — | Manage | Admin | — |
| Answer Keys | Read | Support | — | — | Manage | Admin | — |
| Objections & Refunds | Own | Support | — | Refunds | Review | Admin | — |
| Scoring & Normalisation | — | — | — | — | Manage | Admin | — |
| Results & Merit List | After release | — | Read | — | Manage | Admin | Verify |
| Helpdesk Tickets | Own | Manage | Support | Support | Support | Admin | — |
| Notifications | Own | Support | — | Payment | Result | Admin | — |
| Departments | — | — | — | — | Publish | Admin | Verify |
| System Health | — | — | Read | — | Read | Admin | — |
