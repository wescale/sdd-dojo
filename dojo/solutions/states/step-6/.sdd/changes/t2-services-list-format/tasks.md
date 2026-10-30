# T2 — tasks

- [ ] Add `getLastDeploy(serviceId)` to `src/store/catalog-store.ts` (max by `Date.parse(deployedAt)`, most recently recorded on a tie, `undefined` if none). `npx tsc --noEmit`
- [ ] In `tests/services.test.ts`, update the `GET /services` test to expect `version` and `lastDeployedAt` and no `currentVersion`, rewrite the caller-seed test (line 55) to expect `[{ id: "solo", name: "Solo", team: "core", version: "0.1.0", lastDeployedAt: null }]`, and add tests for the per-service `lastDeployedAt`/`version` values, the staging-newer-than-production case and the instant-vs-string case (all expected to fail for now). `npx vitest run tests/services.test.ts`
- [ ] In `src/routes/services.ts`, make `GET /services` return new objects `{ id, name, team, version: currentVersion, lastDeployedAt: store.getLastDeploy(id)?.deployedAt ?? null }`; leave `GET /services/:id` unchanged. `npx vitest run tests/services.test.ts`
- [ ] In `tests/services.test.ts`, add tests that a `staging` `POST /deploys` (clock `2026-05-01T12:00:00.000Z`) changes only `billing-api`'s `lastDeployedAt`, and a `production` one changes both `version` (`1.5.0`) and `lastDeployedAt` in `GET /services`. `npx vitest run tests/services.test.ts`
- [ ] Run the full suite. `npm test`
