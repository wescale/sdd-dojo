# T1 — Lister les déploiements d'un environnement

## Why

During an incident, SRE needs to see what was recently deployed to one environment ("what went
to prod this morning?"). Catalog can record a deploy and read it by `id`, but cannot list deploys.

## What changes

- `src/store/catalog-store.ts`: add `listDeploysByEnvironment(env, limit)` returning that
  environment's deploys, newest first by `deployedAt`, at most `limit` of them.
- `src/routes/deploys.ts`: add `GET /environments/:env/deploys`. Check `:env` with `isEnvironment`
  (`src/lib/env.ts:5`), parse and check `limit`, throw `notFound` / `invalidRequest`
  (`src/lib/http-error.ts:14-16`).
- `tests/deploys.test.ts`: add a `describe("GET /environments/:env/deploys")` block.

## Conventions followed

None yet. (`.sdd/specs/` does not exist.)

## Needs your call

- [DECIDED] 404 `not_found` wins: the environment is checked before `limit`, so `GET /environments/qa/deploys?limit=0` → 404 — an unknown environment is the resource not existing, whatever the query says (author's answer).
- [DECIDED] Only the canonical decimal form of an integer in 1–50 is accepted (`^[1-9][0-9]*$`, then the range check); `03`, `+3`, `3.0`, ` 3` and an empty `?limit=` are refused with 400 `invalid_request` — ticket: « Toute autre valeur … est refusée » (author's answer).
- [DECIDED] Environment is matched exactly, case-sensitive: `Production` → 404 `not_found` — ticket says "casse comprise", and `isEnvironment` (`src/lib/env.ts:5-6`) is already a case-sensitive `includes`.
- [DECIDED] Unknown environment message: `Environment "<env>" not found`, via `notFound` (`src/lib/http-error.ts:14`) — same pattern as `Deploy "<id>" not found` at `src/routes/deploys.ts:44`.
- [DECIDED] Invalid `limit` message: `limit must be an integer between 1 and 50`, via `invalidRequest` (`src/lib/http-error.ts:16`); the ticket only fixes status and code.
- [DECIDED] A repeated parameter (`?limit=3&limit=4`) is refused with 400 `invalid_request` — the ticket says "Toute autre valeur … est refusée"; Express turns it into an array, which is not an integer.
- [DECIDED] Sort by the parsed instant (`Date.parse(deployedAt)`), not by string — seed values have no milliseconds (`src/store/seed.json:40`, `2026-01-05T09:12:00Z`) while new deploys get `toISOString()` with `.000Z` (`src/routes/deploys.ts:36`), so string order and time order can differ.
- [DECIDED] Equal `deployedAt`: the most recently recorded deploy comes first (reverse insertion order) — the store appends in recording order (`src/store/catalog-store.ts:49`), and two deploys posted with the same clock tick otherwise have no order.
- [DECIDED] Each item is the stored `Deploy` object unchanged, the same object `GET /deploys/:id` returns (`src/routes/deploys.ts:45`), so the format matches the ticket.
- [DECIDED] Default `limit` is 10, max 50, kept as named constants in `src/routes/deploys.ts` — ticket "au plus **10**" and "entre **1 et 50**".
