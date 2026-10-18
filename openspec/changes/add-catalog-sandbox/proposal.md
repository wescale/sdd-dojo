# Proposal

## Why

Every later piece of the SDD Dojo (reference factory, gates, conductor, facilitator kit) runs
against the sandbox app and its backlog, so they have to exist first. This change builds the
"Catalog" app, its three tickets, and the hidden acceptance suites that later gates rely on to
give reproducible verdicts. Implements design §6 (sandbox app, tickets T1–T3, T2 landmine) and
the objective parts of §8.2 (hidden acceptance suites for T1 and T3). Layout follows §4.

## What Changes

- Add `dojo/sandbox-template/`: a small TypeScript/Express "Catalog" app (services + deploys
  registry, ~10 source files), with an in-memory store seeded from JSON, a `buildApp()` factory
  that the hidden suites import, vitest + supertest tests that pass, and `.claude/settings.json`
  pinning Opus.
- Add `scripts/release-notes.ts` to the template. It reads `currentVersion` from `GET /services`
  and has **no test on purpose**: this is the T2 landmine.
- Add `backlog/T1.md`, `T2.md`, `T3.md` (in French), written like real tickets:
  - T1: per-environment deploys with edge cases.
  - T2: the innocent-looking rename that breaks the release script.
  - T3: date-range deploys per service, which must follow conventions T1 established.
- Add `dojo/gates/acceptance/`: hidden vitest suites for T1 and T3, run against any sandbox
  path. Also add reference patches and a self-test showing each suite fails on the pristine
  template, passes once the reference patch is applied, and fails on deliberately wrong
  implementations.
- Add a root `.gitignore` (`sandbox/`, `node_modules/`, `dojo/.dojo/`).

Out of scope here: setup automation (copy template → `sandbox/`) belongs to
`add-dojo-conductor`. Gate scripts that call the suites belong to `add-gates`.

## Capabilities

### New Capabilities

- `catalog-api`: baseline HTTP behavior of the Catalog sandbox app (services, deploys, error
  shape, fresh app per instance, self-contained setup).
- `catalog-release-notes`: the release-notes script, which consumes `GET /services`, and its
  deliberate lack of test coverage (the T2 landmine).
- `catalog-backlog`: the three workshop tickets and what each must and must not say.
- `ticket-acceptance`: hidden acceptance suites for T1 and T3, and their guarantees (hidden from
  participants, run against any sandbox, fair, self-verified).

### Modified Capabilities

None. There are no existing specs.

## Impact

- New: `dojo/sandbox-template/**`, `dojo/gates/acceptance/**`, `dojo/package.json` (dev
  dependencies for the acceptance runner), `.gitignore`.
- No change at the repo root besides `.gitignore`: no `CLAUDE.md` or `.claude/` is added for the
  workshop (§4).
- Note: OpenSpec's own `.claude/` authoring tooling sits at the root and conflicts with the §4
  rule for the *shipped* repo. It has to be handled before release (tracked in
  `add-facilitator-kit`).

## Roadmap

This is change 1 of 5, in dependency order:

1. **add-catalog-sandbox** (this change): app, backlog, landmine, hidden acceptance suites.
2. **add-reference-factory**: `ref-*` skills/agents in `dojo/solutions/`, plus per-step
   snapshots (`solutions/states/step-N/`) made by actually running them on the sandbox with Opus.
3. **add-gates**: gate scripts `00–06.ts`, rubrics, and the `dojo-gate` agent. Verified to pass
   on the snapshots and to FAIL on skills built from bare seed prompts.
4. **add-dojo-conductor**: the `/dojo` skill (screens, menus, state, setup, rescue), the
   `dojo-tutor` agent, statusline, SessionStart hook, achievements.
5. **add-facilitator-kit**: README, Excalidraw slides, facilitator notes, dry-run checklist.
