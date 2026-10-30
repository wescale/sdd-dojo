# T1 — implementation notes

## Deviations
- Task 2: the new tests were not run to green on their own (the task expects them to fail until
  the route exists); the box was ticked once Task 3 made `npx vitest run tests/deploys.test.ts` pass.
- Task 3 / Task 6: the `limit` parsing (`parseListLimit` in `src/routes/deploys.ts`) was written
  in Task 3 instead of Task 6 — Task 2's `limit=3`, `limit=1`/`50` and same-`deployedAt`
  (`limit=2`) tests cannot pass while the route ignores `limit`, so Task 3's command could not
  go green as written. Task 6 then had nothing left to add; its command passed unchanged.
- Task 4: the `Production` 404 test also asserts the exact body
  (`Environment "Production" not found`), not just `error.code` as the spec delta requires.

## Follow-ups
- None.
