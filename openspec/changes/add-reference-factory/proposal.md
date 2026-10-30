# Proposal

## Why

Rescue (§5.4), the gates (§8) and the dry-run (§11) all need a known-good factory and known-good
sandbox states to point at. Without them, rescue has nothing to install, change 3 has nothing to
verify its gates against, and nobody has checked that the step contracts can actually be met on
Opus within the workshop's time box. This change builds the reference factory (`ref-*` skills and
agents) and the per-step sandbox snapshots, produced by running that factory on the sandbox with
Opus. Implements design §4 (`dojo/solutions/` layout), §5.4 (rescue material), §7 (what each step
builds) and the contract side of §8.2 (each reference output meets its step's blocking checks).

## What Changes

- Add `dojo/solutions/skills/` and `dojo/solutions/agents/`: the reference factory, written in
  English, named with the `ref-` prefix so rescue can rename it to the participant's prefix with
  a single substitution.
  - `ref-plan` (step 1): ticket → `.sdd/changes/<id>-<slug>/` with `proposal.md` (with a
    `Needs your call` section), `spec-delta.md` (WHEN/THEN scenarios) and `tasks.md` (checkboxes,
    each ending with a validation command, real file paths only).
  - `ref-implement` (step 2): stops on OPEN items, runs the tasks, ticks boxes, records
    deviations in `notes.md`, and commits locally.
  - `ref-review` + `ref-reviewer` agent (step 3): a review loop in a fresh context, one verdict
    per spec scenario, CRIT/IMPT findings in `review.md`, review → fix up to 3 passes.
  - `ref-archive` (step 4): folds the spec-delta into `.sdd/specs/<domain>/spec.md` and moves the
    change folder to `.sdd/archive/<date>-<id>-<slug>/`.
  - `ref-blindspot` agent + an updated `ref-plan` that dispatches it (step 5).
  - `ref-auto` (boss): chains plan → implement → review loop → archive.
  - Per-step versions where a component changes between steps (`ref-plan` before and after
    step 5), plus a manifest saying what rescue installs at each step.
- Add `dojo/solutions/states/step-1/` … `step-6/`: the sandbox file tree at the end of each step
  (step 6 = boss), produced by running the reference factory on a fresh sandbox with Opus, with
  the human decisions the workflow needs (answering OPEN items) recorded.
- Add a build script that regenerates the snapshots headlessly (`claude -p`, Opus), and a cheap
  deterministic check that validates them: the T1 acceptance suite passes from step 2 on, the T3
  suite passes on step 6, `npm test` is green on every code-changing state, and each state meets
  its step's file contract from §8.2.
- Add short French notes per step (`dojo/solutions/notes/step-N.md`) on what the reference does
  and why, for rescue step 4 (« ce que la solution de référence fait différemment »).

Out of scope here: the gate scripts and rubrics (`add-gates`, which will use these snapshots as
its passing fixtures), the rescue flow itself, prefix renaming at runtime and progress
bookkeeping (`add-dojo-conductor`), and the seed prompts shown in step briefs
(`add-dojo-conductor`).

## Capabilities

### New Capabilities

- `sdd-artifacts`: the on-disk contract between factory stages (`.sdd/` layout, required
  sections and markers in each file, the OPEN/DECIDED convention, the `review.md` and `notes.md`
  formats). The reference factory produces it and the gates check it.
- `reference-factory`: the `ref-*` skills and agents, what each one does, the per-step versions,
  the rescue manifest, and the rule that one prefix substitution yields a consistent factory.
- `rescue-snapshots`: the per-step sandbox states, what they contain and exclude, how they are
  produced, and how they are verified.

### Modified Capabilities

None. `ticket-acceptance` is reused as is: the snapshots are checked against it, but its
requirements do not change.

## Impact

- New: `dojo/solutions/**` and npm scripts in `dojo/package.json` (build and check the
  snapshots). No new runtime dependencies. The build script needs a local, logged-in `claude`
  CLI. The check script does not.
- The hidden acceptance suites are unchanged. The sandbox template only gains
  `"moduleDetection": "force"` in `tsconfig.json`, so `npx tsc --noEmit` passes on it
  (`scripts/release-notes.ts` uses top-level `await`); the file itself is untouched.
- Snapshot generation uses real Opus runs (several minutes per step). The resulting states are
  committed, so later changes and the workshop never need to regenerate them.
- Nothing is added at the repo root (§4).
