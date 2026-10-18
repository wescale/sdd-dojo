# Tasks

## 1. Repository scaffolding

- [ ] 1.1 Add root `.gitignore` (`sandbox/`, `node_modules/`, `dojo/.dojo/`) and verify `git check-ignore sandbox/x dojo/.dojo/x` lists both
- [ ] 1.2 Create `dojo/sandbox-template/` with `package.json` (express, vitest, supertest, tsx, typescript; scripts `test`, `dev`, `release-notes`; `engines.node >= 20`), `tsconfig.json`, `vitest.config.ts` (include `tests/**` only) and `.claude/settings.json` `{ "model": "opus" }`, then verify `cd dojo/sandbox-template && npm install` succeeds and commit `package-lock.json`

## 2. Catalog app baseline

- [ ] 2.1 Add `src/lib/env.ts` (`ENVIRONMENTS`, `isEnvironment`) and `src/lib/version.ts` (`parseVersion`, `compareVersions`), with unit coverage in `tests/deploys.test.ts`, and verify `npm test`
- [ ] 2.2 Add `src/domain/service.ts`, `src/domain/deploy.ts` and `src/store/catalog-store.ts` + `seed.json` (≥ 4 services, >10 production deploys, distinct `deployedAt`), and verify with a seed sanity test via `npm test`
- [ ] 2.3 Add the shared error helper and `src/routes/services.ts` (`GET /services`, `GET /services/:id`), with `tests/services.test.ts` covering the catalog-api service scenarios, and verify `npm test`
- [ ] 2.4 Add `src/routes/deploys.ts` (`POST /deploys`, `GET /deploys/:id`, production `currentVersion` bump, downgrade rejection), with `tests/deploys.test.ts` covering the catalog-api deploy scenarios, and verify `npm test`
- [ ] 2.5 Add `src/app.ts` (`buildApp({ seed?, now? })`, marked as a stable external contract) and `src/server.ts`, with an isolation test (custom seed, no shared state), and verify `npm test` and `npm run dev` + `curl localhost:3000/services`
- [ ] 2.6 Check the size budget: ~10 source files under `src/`, no file over ~80 lines. Verify with `find dojo/sandbox-template/src -name '*.ts' | xargs wc -l`

## 3. Release-notes landmine

- [ ] 3.1 Add `scripts/release-notes.ts` (global `fetch`, `CATALOG_URL`, local `ServiceDto` type reading `currentVersion`, prints `- <name>: <version>`) and verify against `npm run dev` with `npm run release-notes`
- [ ] 3.2 Verify the landmine in a temp copy: rename `currentVersion` → `version` in the route and tests only, then confirm `npm test` is green and `npm run release-notes` exits 0 printing `undefined`. Record the commands in `dojo/gates/acceptance/README.md`
- [ ] 3.3 Verify discoverability and isolation: `grep -rl currentVersion dojo/sandbox-template --exclude-dir=node_modules` lists the script, and `grep -rl release-notes dojo/sandbox-template/tests` is empty

## 4. Backlog tickets (French)

- [ ] 4.1 Write `backlog/T1.md` (per-environment deploys, newest first, JSON array, `limit` default 10 and integer 1–50 else 400, unknown env 404, standard error body) and verify every T1-suite assertion maps to a sentence in the ticket
- [ ] 4.2 Write `backlog/T2.md` (rename `currentVersion` → `version` in `GET /services`, add `lastDeployedAt`, routine tone) and verify `grep -iE 'release|script|consomm' backlog/T2.md` is empty
- [ ] 4.3 Write `backlog/T3.md` (inclusive `from`/`to` ISO-8601, each optional, invalid date or `from > to` → 400, unknown service 404, « mêmes conventions que la liste des déploiements par environnement ») and verify it states no sort order or limit values

## 5. Hidden acceptance suites

- [ ] 5.1 Add `dojo/package.json` (vitest, supertest, tsx, typescript) and `dojo/gates/acceptance/vitest.config.ts` (reads `SANDBOX_PATH`, aliases `@sandbox/app`, fails fast if `src/app.ts` is missing), and verify that running without a valid path exits non-zero with the file name
- [ ] 5.2 Write `dojo/gates/acceptance/t1.acceptance.test.ts` with its own seed, covering the ticket-acceptance T1 requirement (status + `error.code` only), and verify it fails against a pristine template copy
- [ ] 5.3 Write `dojo/gates/acceptance/reference/t1.patch` (minimal T1 implementation + tests in the sandbox's style) and verify the T1 suite passes on a template copy with the patch applied, and that the copy's own `npm test` stays green
- [ ] 5.4 Write `dojo/gates/acceptance/t3.acceptance.test.ts` (own seed, date-range rules, 404, T1-consistency checks) and `reference/t3.patch` on top of T1, and verify the suite fails on T1-only and passes on T1+T3
- [ ] 5.5 Write `dojo/gates/acceptance/selftest.ts` + `npm run selftest:acceptance` (pristine → RED, reference → GREEN, mutants → RED: oldest-first, clamped limit, 400-for-unknown-env, exclusive date bounds, T3 default limit 20) and verify it exits 0 and prints one line per case
- [ ] 5.6 Document in `dojo/gates/acceptance/README.md` how to run a suite against a sandbox path, the JSON reporter flag for gates, and the self-test, and verify the documented commands run as written

## 6. Integration check

- [ ] 6.1 Simulate setup by hand: `cp -r dojo/sandbox-template /tmp/sbx && cd /tmp/sbx && npm install && git init && git add -A && git commit -m "initial catalog app" && npm test`. Verify it is green, that `/tmp/sbx` contains no acceptance file, and that the T1 suite run with `SANDBOX_PATH=/tmp/sbx` fails as expected
- [ ] 6.2 Run `openspec validate add-catalog-sandbox --strict` and verify it passes

## Workflow follow-up

- Archive the change once the user approves, so `openspec/specs/` holds the four capabilities
  for later changes to reference.
- Change 2 (`add-reference-factory`) should confirm that its step-2 and boss snapshots pass these
  suites.
