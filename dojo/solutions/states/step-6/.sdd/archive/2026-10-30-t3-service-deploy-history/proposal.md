# T3 — Historique des déploiements d'un service sur une période

## Why

Post-mortems and monthly reviews need every deploy of one service over a period, across all
environments (`backlog/T3.md:5-7`). Today deploys can only be listed per environment.

## What changes

- `src/store/catalog-store.ts`: add `listDeploysByService(serviceId, range, limit)` returning the
  service's deploys with `from <= Date.parse(deployedAt) <= to` (each bound optional), newest
  first, most recently recorded first on a tie — the same order as `listDeploysByEnvironment`
  (`src/store/catalog-store.ts:43-51`), which stays untouched.
- `src/routes/deploys.ts`: add a strict `parseDateParam(name, raw)` next to `parseListLimit`
  (`src/routes/deploys.ts:10-18`) and the route `GET /services/:id/deploys` in `deploysRouter`.
- `tests/deploys.test.ts`: new `describe("GET /services/:id/deploys")` block.
- Unchanged: `src/routes/services.ts`, `tests/services.test.ts`, `src/app.ts` (see the T2 item
  below).

## Conventions followed

- `.sdd/specs/deploys/spec.md`: response items equal `GET /deploys/<id>`; newest first by the
  `deployedAt` instant, most recently recorded first on a tie; `limit` default 10, canonical
  integer 1–50, never clamped, repeated value refused, message
  `limit must be an integer between 1 and 50`; error body `{ error: { code, message } }`;
  unknown resource wins over an invalid `limit`; known resource without deploys returns `[]`.

## Needs your call

- [DECIDED] A date-only `to` means the end of that day, inclusive: `to=2026-03-15` keeps every
  deploy up to `2026-03-15T23:59:59.999Z`, so a deploy at `2026-03-15T10:00:00Z` is included —
  the ticket's own question « entre le 1er et le 15 mars » (`backlog/T3.md:6-7`) must return the
  15th. A date-only `from` stays the start of its day. The `from` after `to` check compares these
  effective instants, so `from=2026-03-15T12:00:00Z&to=2026-03-15` is valid (author's answer).
- [DECIDED] Unknown service wins over an invalid date: `GET /services/ghost/deploys?from=not-a-date`
  is `404 not_found`; the service is checked before any query parameter, as for an invalid
  `limit` (author's answer).
- [DECIDED] Unknown service wins over an invalid `limit`: `GET /services/ghost/deploys?limit=0`
  is `404` — the ticket sends `limit` and errors to the environment-list conventions
  (`backlog/T3.md:24-25`), and the spec has exactly this scenario for that list.
- [DECIDED] 404 body `{ "error": { "code": "not_found", "message": "Service \"ghost\" not found" } }`
  — same text as `src/routes/services.ts:14` and `src/routes/deploys.ts:36`. The service id is
  matched case-sensitively via `store.getService` (`src/store/catalog-store.ts:31-33`).
- [DECIDED] Accepted date forms: `YYYY-MM-DD` (read as `T00:00:00Z`) and
  `YYYY-MM-DDTHH:MM:SS` with optional `.fff` fraction and a `Z` or `±HH:MM` offset — the two
  examples of `backlog/T3.md:16-17` plus their ISO-8601 variants that name one instant. Refused
  with 400: a date-time without offset (it would depend on the server's timezone), impossible
  calendar dates (`2026-02-30`), non-zero-padded or non-ISO text (`2026-3-1`, `March 1 2026`),
  the empty value, and a repeated parameter — the same strictness as `parseListLimit`
  (`src/routes/deploys.ts:10-13`, refuses non-canonical and repeated `limit`).
- [DECIDED] Bounds compare instants (`Date.parse`), never strings: `to=2026-04-10T13:50:00.000Z`
  and `to=2026-04-10T15:50:00+02:00` both include `dep-020` stored as `2026-04-10T13:50:00Z`
  (`src/store/seed.json:173`); string comparison would drop it.
- [DECIDED] Messages: `from must be an ISO-8601 date`, `to must be an ISO-8601 date`,
  `from must not be after to`. `from` equal to `to` is accepted (inclusive filter,
  `backlog/T3.md:18-19`).
- [DECIDED] Validation order after the service lookup: `from`, then `to`, then `from` after `to`,
  then `limit` — a fixed tie-break between 400s that only changes the message.
- [DECIDED] Range is filtered before `limit` is applied: `limit` caps the filtered list, as it caps
  the environment-filtered list (`src/store/catalog-store.ts:47-50`).
- [DECIDED] The route lives in `deploysRouter`, not `servicesRouter`: it needs `parseListLimit`,
  and `src/routes/services.ts` and `tests/services.test.ts` are being rewritten by the unarchived
  T2 change (`.sdd/changes/t2-services-list-format/proposal.md`). Express 5 `:id` does not match
  `/`, so `/services/:id` (`src/routes/services.ts:12`) never catches `/services/x/deploys`, which
  reaches `deploysRouter` (`src/app.ts:27-28`). T3 tests never read the `/services/:id` body.
- [DECIDED] The sort of `listDeploysByEnvironment` is not factored out, so T2's planned
  `getLastDeploy` does not conflict with a moved helper.
- [DECIDED] billing-api has exactly 10 seed deploys (`src/store/seed.json`), equal to the default
  `limit` — the default-limit scenario uses a caller seed with 11 deploys of one service, and the
  bundled-seed scenarios pass `limit` explicitly.
- [DECIDED] Ordering by instant and inclusive bounds are tested with a caller seed whose array
  order differs from its `deployedAt` order and mixes `Z` and `.000Z` forms — the gap T1's review
  found (`.sdd/archive/2026-10-30-t1-list-environment-deploys/review.md`, Pass 1).
