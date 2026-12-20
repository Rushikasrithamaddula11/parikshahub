# Exact Answer Evaluation Engine (Phase 4)

Implementation: [exact-scoring.ts](../packages/shared/src/exact-scoring.ts)

## Zero Floating-Point Arithmetic
All raw scoring calculations run in integer **centimarks** (`1.00 mark = 100 centimarks`):
- **Correct answer:** `+100` (`+1.00`)
- **Wrong answer:** `-25` (`-0.25`)
- **Unanswered:** `0` (`0.00`)
- **Dropped question:** `+100` (`+1.00` for every candidate; never negatively scored)
- **Multiple accepted answers:** Any option in `acceptedOptions` awards `+100`

Values are formatted deterministically via integer division/modulo (`formatCentimarks()`), eliminating IEEE-754 floating-point drift across 150-question papers and 900,000 candidates.
