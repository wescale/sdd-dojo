# Design

## Context

See proposal.md for the why. Facts that shape the approach:

- `dojo/evals/` is self-contained: nothing outside it imports from it. Its only links are the
  `evals` npm script, `evals/**/*.test.ts` in `dojo/vitest.config.ts`, `dojo/evals/reports/` in the
  root `.gitignore`, and mentions in `dojo/tools/README.md`, `tools/progress.ts` and `tools/dojo.ts`
  comments.
- `dojo/fixtures/demo/` (step 99) looks like eval material but is not: `testkit.ts`,
  `gates/demo.test.ts` and most `tools/*.test.ts` run on it, and `dojo.ts init` defaults to it.
- The design draft is cited about 30 times outside the archive: the Purpose of 11 main specs,
  3 requirement bodies (rescue-snapshots, facilitator-kit, dojo-setup), header comments in
  `tools/`, `gates/` and `solutions/tools/`, the two READMEs, `facilitator/notes.md`, and
  `openspec/config.yaml` (context + the proposal rule « Reference the design doc section(s) »).
- `openspec/changes/archive/` also cites it, as history.
- The `explore-docker-dojo` branch (worktree `.claude/worktrees/explore-docker`) is another
  session's work and still holds `dojo/evals/`.

## Goals / Non-Goals

**Goals:**
- After apply, `git ls-files` lists no eval harness, no play-through note and no design draft, and
  no live file points to them.
- `npm test`, `npm run band:check`, `npm run solutions:check` and `npm run selftest:acceptance`
  stay green; participants see no difference.

**Non-Goals:**
- Rewriting archived changes: they keep their « design §N » and eval wording as history.
- Touching the demo fixture, `DOJO_SESSIONS=off` (a tested switch of the session extract, useful
  without evals), the explore-docker worktree or its branch, `backup/main-before-email`, or the
  author's local `sandbox/` and `dojo/.dojo/`.
- Pushing: the author decides when.

## Decisions

**D1. Remove `dojo-evals` as a capability, not trim it.** Every requirement goes under REMOVED; the
archive leaves an empty main spec, which is then deleted by hand
(`openspec/specs/dojo-evals/`). Alternative: keep the spec as documentation of a deleted tool;
rejected, a spec without code is exactly the leftover the change removes.

**D2. Session-evidence keeps its behavior, loses the eval wording.** The four requirements are
MODIFIED with the same rules. `openspec validate` refuses renaming a scenario inside MODIFIED, so the
two titles « Eval sandbox in the temp folder » and « Headless judge reads the diff » are kept in
the delta and hand-renamed after archive to « Sandbox reached through a symlink » and « Judge reads
the diff ». The settings allow rules stay: the interactive judge needs them too.

**D3. Design citations: drop, don't replace.** In live files, « (design §N) » and « design §N, » are
removed; the sentence must still read on its own. Where the citation carried meaning it is
replaced by the thing itself: rescue-snapshots « checks of design §8.2 » → « checks of its step's
gate »; facilitator-kit « agenda of design §2 » → « 2-hour agenda (intro, hands-on, wrap-up) ».
References to an archived change's decision (« D3 of add-step-2-implement ») stay: the archive is
in the repo. Bare « D1 », « D5 », « D6 » in code headers that meant the design draft's own
decisions are dropped with it.

**D4. `openspec/config.yaml`.** Context: drop the reference-design paragraph, « (design §4) », the
roadmap paragraph and §14; add one line « Roadmap complete (add-catalog-sandbox →
add-facilitator-kit, see openspec/changes/archive/). The main specs and README are the
reference. » `CFP: cfp.md` stays. Rules: drop the proposal rule « Reference the design doc
section(s) ».

**D5. Branches.** Work on a branch `remove-dev-leftovers` from `main`, commit, archive, then
fast-forward `main` like earlier changes. Merged branches go with `git branch -d` (not `-D`), so git
refuses any that is not merged into `main`.

## Risks / Trade-offs

- [The explore-docker branch edits `dojo/evals/` and cites the design] → its rebase on `main` will
  conflict; the proposal and the final summary say so, and that session drops those parts. Nothing
  in its worktree is touched here.
- [Losing the design's « why »] → it stays in git history (last commit before deletion) and in
  the archived changes; the author asked for the deletion.
- [A future step change has no eval harness] → gate unit tests on `states/step-N`,
  `solutions:check` and a play-through cover it; the harness can be restored from history.
- [Purpose sections and two scenario titles are hand-edited after archive] → listed as tasks with a
  grep that must come back empty.
