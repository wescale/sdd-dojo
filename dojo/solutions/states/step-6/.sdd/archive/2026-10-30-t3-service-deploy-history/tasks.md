# T3 — tasks

- [x] Add `listDeploysByService(serviceId, { from, to }, limit)` to `src/store/catalog-store.ts` (instant bounds, inclusive, newest first, recorded order on a tie, limit after filtering), leaving `listDeploysByEnvironment` untouched. `npx tsc --noEmit -p .`
- [x] Add `parseDateParam(name, raw)` to `src/routes/deploys.ts` (forms and messages from the `[DECIDED]` lines; a date-only `to` resolves to `T23:59:59.999Z` of that day, a date-only `from` to `T00:00:00Z`) and the route `GET /services/:id/deploys` in `deploysRouter`: service lookup (404) first, then `from`, `to`, `from` after `to`, `limit`. `npx tsc --noEmit -p .`
- [x] Add a `describe("GET /services/:id/deploys")` block to `tests/deploys.test.ts` with one test per scenario of `spec-delta.md` (caller seeds via `loadDefaultSeed()` for the ordering and default-limit scenarios). `npx vitest run tests/deploys.test.ts`
- [x] Run the full suite. `npm test`
