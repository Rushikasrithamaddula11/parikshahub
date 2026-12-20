# Answer Key Versioning & Recalculation (Phase 4)

- Answer keys are **immutable once published**. Revising a key creates a new `AnswerKeyVersion` (`versionNumber + 1`) with a mandatory `changeReason`.
- Every `SheetScore` references its exact `answerKeyVersionId`, enforced by `UNIQUE ("answerSheetId", "answerKeyVersionId")`.
- Publishing a revision emits `AnswerKeyRevised` and `ResultRecalculationRequested` via the transactional outbox, recalculating all processed sheets into a new `ScoringJob` (`jobType = RECALCULATION`) while preserving previous score versions for full audit traceability.
