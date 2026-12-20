# PARIKSHAHUB — Role & Page Audit Report

All routes live under `apps/web/src/App.tsx` and are wrapped in `<RoleProtected>` backed by `apps/web/src/lib/roleContext.tsx` and `apps/web/src/components/layout/navigation.ts`. Data is powered interactively by `apps/web/src/data/demoDatabase.tsx` (persisted in `localStorage`) so every page works end-to-end without requiring external databases.

| Route | Component | Accessible Roles | Key Actions | Implementation Status |
| --- | --- | --- | --- | --- |
| `/` | `LandingPage` | Public | Navigate to Login or Dashboard | Implemented |
| `/login` | `LoginPage` | Public | Select any of 7 roles & sign in | Implemented |
| `/dashboard` | `DashboardOverviewPage` | All 7 roles | Overview KPIs, sample trend, modal preview | Implemented |
| `/dashboard/register` | `CandidateApplicationPage` | Candidate, Exam Controller, SysAdmin | 2-step registration, 3 district prefs, accessibility, waiver | Implemented (Demo DB) |
| `/dashboard/applications` | `ApplicationsPage` | Candidate, Helpdesk, Controller, Finance, SysAdmin | Search, filter, review modal, Approve/Flag/Reject | Implemented (Demo DB) |
| `/dashboard/payments` | `PaymentsPage` | Candidate, Helpdesk, Finance, SysAdmin | Ledger, CSV export, webhook replay, audit modal | Implemented (Demo DB) |
| `/dashboard/centres` | `ExamCentresPage` | Controller, Helpdesk, SysAdmin | Capacity bars, add centre, cycle readiness | Implemented (Demo DB) |
| `/dashboard/allocation` | `AdminAllocationDashboardPage` | Candidate, Controller, Helpdesk, SysAdmin | Run allocation, shift utilization, run audit history | Implemented (Demo DB) |
| `/dashboard/admit-cards` | `AdmitCardPage` | Candidate, Controller, Helpdesk, SysAdmin | Admit card preview, reissue & QR rotation, QR verifier | Implemented (Demo DB) |
| `/dashboard/scanning` | `ScanningDashboardPage` | Evaluation, Controller, Helpdesk, SysAdmin | Resume interrupted chunks, manual review & audit | Implemented (Demo DB) |
| `/dashboard/answer-keys` | `AnswerKeysPage` | Candidate, Evaluation, Helpdesk, SysAdmin | View v1/v2 keys, publish revised key, exact scorer | Implemented (Demo DB) |
| `/dashboard/objections` | `ObjectionsPage` | Candidate, Finance, Evaluation, Helpdesk, SysAdmin | Review ₹100 challenges, Accept & Refund / Reject | Implemented (Demo DB) |
| `/dashboard/scoring` | `ScoringNormalisationPage` | Evaluation, SysAdmin | Shift mean/stdDev stats, raw vs normalised table | Implemented (Demo DB) |
| `/dashboard/results` | `ResultsPublicationPage` | Candidate, Evaluation, Controller, Dept, SysAdmin | Readiness checklist, IST embargo toggle, merit list, revisions | Implemented (Demo DB) |
| `/dashboard/helpdesk` | `HelpdeskPage` | All except Department | Create tickets, SLA badges, resolve | Implemented (Local State) |
| `/dashboard/notifications` | `NotificationOperationsPage` | Candidate, Helpdesk, Finance, Evaluation, SysAdmin | Multi-channel delivery queue & retry | Implemented (Demo DB) |
| `/dashboard/departments` | `DepartmentOperationsPage` | Department, Evaluation, SysAdmin | Verify candidate result authenticity, retry sync | Implemented (Demo DB) |
| `/dashboard/health` | `SystemHealthPage` | SysAdmin, Controller, Evaluation | Live `/health` probes against local ports | Implemented |

## Backend API RBAC Note
Backend services enforce RBAC independently via `authContextMiddleware()` and `requireRoles()` in `packages/shared/src/auth.ts`. Frontend route gating (`<RoleProtected>`) complements — and never replaces — backend authorization.
