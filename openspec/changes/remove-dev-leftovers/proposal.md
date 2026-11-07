# Proposal

## Why

The roadmap is complete (add-facilitator-kit was the last change), and the repository still holds
what only served to build the workshop: the `claude -p` eval harness, the play-through notes and the
original design draft. The goal is a clean repository: the dojo, its OpenSpec history, and nothing
else.

This change follows the design doc's build process (§14), then removes the design doc itself:
from now on the main specs under `openspec/specs/` and the README are the reference.

## What Changes

- **Remove the eval harness** `dojo/evals/` (runner, lib, per-step inputs 01–05 and 99, its test,
  README), the `evals` npm script, its vitest include, the `dojo/evals/reports/` gitignore line,
  and the eval mentions in `dojo/tools/README.md` and code comments.
- **Remove the eval requirements from the specs**: the whole `dojo-evals` capability, and the
  « Step N evals » requirement of steps 1 to 5. Requirements that named the eval harness only as an
  example (session evidence, the step 4 seed) keep their behavior, without the eval wording.
- **Remove the play-through notes** `feedback/` (7 files: foundations, steps 1–5, bonus retro).
- **Remove the design draft** `docs/superpowers/specs/2026-10-04-sdd-dojo-design.md`, and every
  live reference to it: the « design §N » citations in the main specs, code comments,
  `dojo/tools/README.md`, `dojo/solutions/README.md`, `dojo/facilitator/notes.md`, and the
  `openspec/config.yaml` context (design pointer, roadmap, §14 build process).
- **Delete the merged local branches** `add-bonus-retro`, `add-facilitator-kit`,
  `add-step-4-archive`, `add-step-5-unknowns` (`git branch -d`).
- Kept: the demo fixture `dojo/fixtures/demo/` (the tools' and gates' unit tests run on it),
  `openspec/changes/archive/`, the root `.claude/` OpenSpec tooling, `cfp.md` (referenced by the
  OpenSpec context), the `backup/main-before-email` and `explore-docker-dojo` branches and the
  `explore-docker` worktree, the author's local `sandbox/` and `dojo/.dojo/`.

No participant-facing behavior changes: screens, gates, judge, rescue and band stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dojo-evals`: every requirement removed (the capability goes away).
- `dojo-step-plan`: « Step 1 evals » removed.
- `dojo-step-implement`: « Step 2 evals » removed.
- `dojo-step-review`: « Step 3 evals » removed.
- `dojo-step-archive`: « Step 4 evals » removed; the seed scenario no longer says « the eval ».
- `dojo-step-unknowns`: « Step 5 evals » removed.
- `dojo-session-evidence`: the symlinked-temp-folder scenario, the session window, the judge input
  and the settings requirement no longer name the eval harness.
- `rescue-snapshots`: « Each checked state meets its step contract » refers to the step's gate
  checks instead of design §8.2.
- `facilitator-kit`: « Minimal facilitator notes » describes the agenda itself instead of design §2,
  and the notes no longer point to the design doc.
- `dojo-setup`: « No planted trap revealed before its step » loses its « (design §6, §7) » citation.

The Purpose sections citing « design §N » (dojo-band, dojo-conductor, dojo-gates, dojo-progress,
dojo-rescue, dojo-session-evidence, dojo-setup, dojo-step-implement, dojo-step-plan,
dojo-step-review, sdd-artifacts) are not delta-able: they are hand-edited at archive time, as in
add-bonus-retro.

## Impact

- `dojo/`: `evals/` deleted; `package.json`, `vitest.config.ts`, `tools/README.md`,
  `solutions/README.md`, `facilitator/notes.md`, and the header comments of `tools/*.ts`,
  `gates/*.ts`, `gates/lib/*.ts`, `solutions/tools/check-states.ts` touched. `npm test` loses
  `evals/evals.test.ts` and must stay green; `band:check` and `solutions:check` unaffected.
- Root: `feedback/`, `docs/` deleted; `.gitignore` and `openspec/config.yaml` edited.
- `openspec/specs/dojo-evals/` deleted at archive.
- The `explore-docker-dojo` branch (add-docker-mode, not merged) still edits `dojo/evals/` and cites
  the design doc: it will conflict on rebase and must drop those parts.
