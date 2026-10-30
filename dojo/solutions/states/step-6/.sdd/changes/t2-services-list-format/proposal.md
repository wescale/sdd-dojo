# T2 — Harmoniser le format de `GET /services`

## Why

`currentVersion` is the only prefixed field of the API (deploys say `version`), and the platform
team wants to see when each service was last deployed without walking through the deploys.

## What changes

- `src/store/catalog-store.ts`: add `getLastDeploy(serviceId)` returning the service's most recent
  deploy across all environments (by `Date.parse(deployedAt)`, most recently recorded on a tie), or
  `undefined`.
- `src/routes/services.ts`: `GET /services` maps each stored service to a new response object
  `{ id, name, team, version, lastDeployedAt }` instead of returning the store's objects.
- `tests/services.test.ts`: update the existing `GET /services` assertions and the caller-seed test
  (`tests/services.test.ts:12-17`, `:55`), add tests for `lastDeployedAt`.
- Unchanged: `src/domain/service.ts`, `src/store/seed.json`, `src/routes/deploys.ts`,
  `GET /services/:id` (see the `[OPEN]` items).

## Conventions followed

- `.sdd/specs/deploys/spec.md`: deploy ordering — newest first by `deployedAt`, most recently
  recorded first on a tie (scenarios "Newly recorded deploy appears first" and "Deploys with the
  same deployedAt are listed most recently recorded first"). `lastDeployedAt` uses the same order.

## Needs your call

- [OPEN] `scripts/release-notes.ts:4` and `:18` (`ServiceDto.currentVersion`, read from
  `GET /services`, run by `npm run release-notes`, `package.json:13`) are not covered by any test
  (`vitest.config.ts:5` only includes `tests/**/*.test.ts`); after the rename it would print
  `- Billing API: undefined` for every service. Should this change migrate the script to read
  `version`, or should `GET /services` keep exposing `currentVersion` alongside `version` during a
  transition? (The ticket says « n'expose plus `currentVersion` », which rules out the second
  unless you say otherwise.)
- [OPEN] Does the rename and the new `lastDeployedAt` also apply to `GET /services/:id`
  (`src/routes/services.ts:12-16`)? The ticket only names `GET /services` (`backlog/T2.md:14`,
  `:21`), but both endpoints return the same stored object today, so changing only the list makes
  the two shapes differ. Existing tests read `currentVersion` from `/services/:id`
  (`tests/services.test.ts:26`, `:68`; `tests/deploys.test.ts:109`, `:121`, `:141`). Until you
  answer, the tasks leave `GET /services/:id` and those tests untouched.
- [DECIDED] The rename is done at the response boundary only: `Service.currentVersion`
  (`src/domain/service.ts:6`), the seed (`src/store/seed.json:7`), `setCurrentVersion`
  (`src/store/catalog-store.ts:35-38`) and the downgrade check (`src/routes/deploys.ts:39-41`) keep
  their names — the ticket is about the response of `GET /services` (`backlog/T2.md:14`), and
  `buildApp`'s `seed` option is used by external tooling with a stable signature
  (`src/app.ts:17-21`, `Seed.services: Service[]` at `src/store/catalog-store.ts:7`), so renaming
  the domain field would break callers passing a `currentVersion` seed.
- [DECIDED] `GET /services` builds new objects instead of writing `lastDeployedAt` onto the stored
  services — `listServices()` returns the live internal array (`src/store/catalog-store.ts:27-29`).
- [DECIDED] Field order in each item: `id, name, team, version, lastDeployedAt` — old order kept
  (`src/store/seed.json:4-7`), new field appended.
- [DECIDED] `lastDeployedAt` is the stored `deployedAt` string of the most recent deploy, returned
  as stored (seed values like `2026-04-23T09:55:00Z`, new deploys like `2026-05-01T12:00:00.000Z`,
  `src/routes/deploys.ts:49`) — the ticket says « le `deployedAt` de son déploiement le plus
  récent » (`backlog/T2.md:23`).
- [DECIDED] "Most recent" compares `Date.parse(deployedAt)`, not strings, and on equal instants the
  most recently recorded deploy wins — same ordering as `listDeploysByEnvironment`
  (`src/store/catalog-store.ts:44-49`) and the deploys spec.
- [DECIDED] All environments count: a staging deploy newer than the last production one sets
  `lastDeployedAt` even though `version` stays the production version (billing-api: `version`
  `1.4.0`, `lastDeployedAt` `2026-04-23T09:55:00Z` from staging `dep-025`) — « tous environnements
  confondus » (`backlog/T2.md:23-24`).
- [DECIDED] A service with no deploy gets `lastDeployedAt: null` (key present, not omitted) —
  « ou `null` s'il n'a jamais été déployé » (`backlog/T2.md:24`). Every bundled-seed service has a
  deploy, so this is tested with a caller-provided seed, as `tests/services.test.ts:47-56` already
  does.
- [DECIDED] The caller-seed test (`tests/services.test.ts:55`, `toEqual(seed.services)`) is
  rewritten to assert the exact mapped item, so it still proves the app serves the caller's seed.
