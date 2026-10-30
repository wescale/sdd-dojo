# T1 — tasks

- [ ] Add `listDeploysByEnvironment(env, limit)` to `src/store/catalog-store.ts`: filter by environment, sort by `Date.parse(deployedAt)` descending with later insertion first on ties, slice to `limit`. `npx tsc --noEmit`
- [ ] In `tests/deploys.test.ts`, add a `GET /environments/:env/deploys` block with the happy-path, environment-filter, `limit=3`, bounds (`1`, `50`), empty-environment, new-deploy-first and same-`deployedAt` scenarios of the spec delta (failing for now). `npx vitest run tests/deploys.test.ts`
- [ ] In `src/routes/deploys.ts`, add `GET /environments/:env/deploys` with named constants for default `limit` 10 and max 50: 404 `not_found` via `notFound` when `!isEnvironment(env)`, call the store, return `200` with the array. `npx vitest run tests/deploys.test.ts`
- [ ] Add tests for the 404 scenarios (`qa`, `Production`, and `qa?limit=0` → 404, not 400) with the exact error body to `tests/deploys.test.ts`. `npx vitest run tests/deploys.test.ts`
- [ ] Add `it.each` tests for raw `limit` = `0`, `51`, `-1`, `2.5`, `abc`, `03`, `%2B3`, `3.0`, `%203`, empty, and `limit=3&limit=4` → 400 `invalid_request` with message `limit must be an integer between 1 and 50`. `npx vitest run tests/deploys.test.ts`
- [ ] Implement the `limit` check in `src/routes/deploys.ts` after the environment check: absent → 10; otherwise must be a string matching `^[1-9][0-9]*$` and ≤ 50, else throw `invalidRequest`, never clamping. `npx vitest run tests/deploys.test.ts`
- [ ] Run the full suite. `npm test`
