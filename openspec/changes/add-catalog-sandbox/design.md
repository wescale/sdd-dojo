# Design

## Context

The repo currently holds only the design doc and the CFP. Design §6 fixes the stack and the file
outline of the app, and §8.2 says which gates rely on the hidden suites. This design settles the
details the doc leaves open: the baseline API, the app factory contract, how the hidden suites
reach a sandbox, and how we prove the suites are right before any reference factory exists.

## Goals / Non-Goals

**Goals:**
- An app small enough to read in 5 minutes, with enough real edge cases to make planning and
  review worthwhile.
- Hidden suites whose verdicts are reproducible and fair. A correct T1/T3 always passes; the
  common wrong readings always fail.
- A T2 landmine that `npm test` cannot see but a text search for `currentVersion` can.

**Non-Goals:**
- Setup automation, gate scripts, and JSON gate output (later changes).
- Persistence, auth, pagination cursors, OpenAPI docs.

## Decisions

### D1. Baseline API (before any ticket)
`GET /services`, `GET /services/:id`, `POST /deploys`, `GET /deploys/:id`. There is no deploy-list
endpoint at all: T1 creates the first one and therefore *sets* the list conventions (sort, limit,
404) that T3 must follow.
- *Alternative:* ship `GET /deploys` with its own conventions. Rejected: T3's
  "consistent with archived T1" would then point to the baseline code instead of the archived
  spec, which kills the knowledge loop.

### D2. Standard error body `{ error: { code, message } }`, codes `not_found` / `invalid_request`
The body is set by the baseline and shared by all routes through one helper. The suites assert
status + `error.code` only, never message text.

### D3. `buildApp(options?: { seed?: Seed; now?: () => Date })` in `src/app.ts`
Each call creates a fresh store from `options.seed`, or from `seed.json` when no seed is given.
`now` drives `deployedAt` for `POST /deploys`. Hidden suites pass their own seed (spec:
independent of participant data). The signature is commented as "used by external tooling, keep
it stable".
- *Alternative:* suites hit a running server seeded from the sandbox's `seed.json`. Rejected:
  slower, needs ports, and breaks if participants edit the seed.

### D4. `compareVersions()` has a real job
It rejects production downgrades on `POST /deploys` (400). This keeps `lib/version.ts` from being
dead code and gives review an extra rule to reason about. `ENVIRONMENTS` in `lib/env.ts` is the
single source of truth that T1's 404 must use.

### D5. Release-notes script uses `fetch` and declares its own local type
`scripts/release-notes.ts` uses Node 20+ global `fetch` against `CATALOG_URL` (default
`http://localhost:3000`). It declares `type ServiceDto = { name: string; currentVersion: string }`
instead of importing domain types, and is run via `npm run release-notes` with `tsx`. It is
excluded from vitest's `include`. Result: the rename compiles, tests stay green, and the output
silently becomes `undefined`.
- *Alternative:* import `Service` from `src/domain`. Rejected: a typecheck would flag the
  rename, and the landmine would stop being an unknown unknown.

### D6. Hidden suites run from `dojo/` with a sandbox path
`dojo/package.json` holds dev dependencies (`vitest`, `supertest`, `tsx`, `typescript`).
`dojo/gates/acceptance/vitest.config.ts` reads `SANDBOX_PATH` and resolves an alias
`@sandbox/app` → `<sandbox>/src/app.ts`. Express is resolved from the sandbox's own
`node_modules`. The command is `SANDBOX_PATH=../sandbox npx vitest run --config
gates/acceptance/vitest.config.ts t1` with `--reporter=json` available for gates. A missing
`src/app.ts` fails fast with a clear message.
- *Alternative:* copy the suites into the sandbox at gate time. Rejected: it leaves files in the
  participant's repo and risks a dirty-tree failure in the step-2 gate.

### D7. Self-verification with reference patches and mutants
`dojo/gates/acceptance/reference/t1.patch` and `t3.patch` (T3 on top of T1) are hand-written
minimal implementations. `dojo/gates/acceptance/selftest.ts`:
1. copies the template to a temp dir and runs `npm install`;
2. expects RED on the pristine copy;
3. applies the patches and expects GREEN;
4. applies each mutant and expects RED.

Mutants are small, documented string substitutions on the patched copy: oldest-first sort,
clamping limit, 400 instead of 404 for an unknown env, exclusive date bounds, a T3 default limit
of 20. Entry point: `npm run selftest:acceptance` in `dojo/`.
- *Alternative:* wait for change 2's snapshots. Rejected: we would build the gates on suites
  nobody has validated. The snapshots can be checked against these suites later as extra
  evidence.

### D8. Ticket wording calibrated per step
T1 states every tested rule explicitly (fairness). T2 reads as a routine rename. T3 states only
the date rules and says « mêmes conventions que la liste des déploiements par environnement »,
so a factory that consults `.sdd/specs/` wins.

## Risks / Trade-offs

- [The reference patches are readable in the repo] → accepted. Anti-cheating is out of scope
  (§12), and solutions are readable anyway.
- [Opus catches the T2 landmine without a blindspot agent] → expected and handled by the
  conductor (§7). The landmine only needs to be invisible to `npm test`, not to a careful
  reader.
- [Participants change the `buildApp` signature] → keep it trivial and add a comment marking it
  as an external contract. The suite reports "cannot build app" as a clear failure message.
- [The T3 suite's "consistent with T1" checks fail a participant whose T1 legitimately differed]
  → T1's rules are fully stated in T1.md and enforced by the T1 suite, so a passing T1 implies
  the conventions T3 inherits.
- [Node version drift] → `engines.node >= 20` in both `package.json` files. The script relies on
  global `fetch`.
