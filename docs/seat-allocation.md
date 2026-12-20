# Seat Allocation (Phase 3)

## Overview
`exam-operations-service` owns seat allocation, centre capacity accounting, and candidate accessibility projections (`parikshahub_exam_ops`). It never reads `application-service`'s database directly.

## Allocation Rules
1. Only eligible candidates (`isEligible = true`: completed application + confirmed payment or approved fee waiver) are processed.
2. Candidates are stably sorted by `(submittedAt ASC, candidateId ASC)`.
3. District preferences are evaluated strictly in order: Preference 1 → Preference 2 → Preference 3.
4. Accessibility requirements:
   - `requiresGroundFloor`: skips centres without ground-floor facilities or where `allocatedAccessibleSeats >= accessibleSeats`.
   - `requiresScribe`: skips centres without scribe rooms or where `allocatedScribeSeats >= scribeSeats`.
5. No centre/shift may ever exceed `totalSeats`.
6. Candidates without suitable capacity are recorded as `WAITLISTED` (or `UNALLOCATED`) with an explicit `failureReason` — never discarded silently.

## Status Transitions
```text
PENDING     -> ALLOCATED | WAITLISTED | UNALLOCATED | CANCELLED
ALLOCATED   -> REALLOCATED | CANCELLED
WAITLISTED  -> ALLOCATED | UNALLOCATED | CANCELLED
UNALLOCATED -> ALLOCATED | WAITLISTED | CANCELLED
REALLOCATED -> ALLOCATED | CANCELLED
CANCELLED   -> (terminal)
```

## Database Integrity
- Partial unique index `seat_alloc_one_active_per_candidate`: `UNIQUE ("examCycleCode", "candidateId") WHERE status = 'ALLOCATED'`
- SQL `CHECK` constraint `chk_centre_capacity_bounds_p3`: enforces `0 <= allocated <= total` across general, accessible, and scribe seats.
- Overlapping runs are rejected with `409 Conflict` when a `QUEUED` or `RUNNING` `AllocationRun` already exists for the exam cycle.
