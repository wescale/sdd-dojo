# T3 — implementation notes

## Deviations
- Review pass 1: added two scenarios to `spec-delta.md` with their tests in `tests/deploys.test.ts` — "Service id is matched case-sensitively" (proposal `[DECIDED]` on `store.getService`) and "Deploys at the same instant list the most recently recorded first" (tie-break of `.sdd/specs/deploys/spec.md`). No code change.

## Follow-ups
- `parseDateParam` accepts a fraction of 1 to 3 digits (`.f`, `.ff`, `.fff`); longer fractions are refused with 400. The proposal names only `.fff`, so this is a reading of it rather than a decided rule.
- `listDeploysByService` repeats the map/sort/slice of `listDeploysByEnvironment` on purpose (proposal: no shared helper while T2 is unarchived); it could be factored out once T2 lands.
