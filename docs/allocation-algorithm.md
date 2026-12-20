# Allocation Algorithm

Implementation: [allocation.ts](../packages/shared/src/allocation.ts) (`ALLOCATION_ALGORITHM_VERSION = "v2-deterministic-accessible"`)

## Deterministic Guarantees
- **Input Sorting:** Eligible candidates are sorted by `(submittedAt ASC, candidateId ASC)`. Centres/shifts are sorted by `(centreCode ASC, shiftCode ASC)`.
- **No Randomness:** No `Math.random()` or non-deterministic map iteration is used.
- **Snapshot Hashing:** Every run computes a SHA-256 `inputSnapshotHash` over the sorted candidate and centre-shift input arrays. Re-running allocation against unchanged input returns the exact same allocation decisions and reuses the completed run idempotently.

## Complexity & Scale (~900,000 applicants)
- Pre-grouping slots by district gives `O(1)` lookup per preference.
- Worst-case runtime per run is `O(N log N + N * P * C_d)` where `N` is candidate count, `P = 3` preferences, and `C_d` is centres per district (~15 centres × 3 shifts = 45 slots).
- Seat locations are formatted deterministically (`GF-xx-Syy`, `SR-xx-Syy`, `RM-xx-Syy`) based on the running ordinal inside each centre-shift.
