# Tasks

Commands run from `dojo/` unless stated otherwise. Before editing: `ListAgents` and `git status`
(parallel sessions), then branch `add-step-5-unknowns` from `main`.

## 1. Checks before building

- [x] 1.1 Check that `states/step-5` passes the reference checker, and that its T2 plan passes gate 01's checks run on `t2-*` (by hand, from a copy). Validate: `npm run solutions:check -- --step 5`

## 2. Gate 05

- [x] 2.1 Move gate 01's checks to `gates/lib/plan-gate.ts` as `planGate(ctx, ticket)` (D2); gate 01 calls it with T1, its tests unchanged. Validate: `npx vitest run gates/01.test.ts`
- [x] 2.2 Write `gates/05.ts` (`planGate` with T2) and `gates/05.test.ts`: step 5 rescued for `dp` passes with the eight check ids; passes when `release-notes` is no longer `[OPEN]` and when the T2 folder is untracked; fails `change` with « lance /dp-plan T2 » when nothing was planned for T2. Validate: `npx vitest run gates/05.test.ts`

## 3. Step 5 content

- [x] 3.1 Write `steps/05-unknowns.md` from D1: frontmatter (no `freeze`), Objectif with the article URL, Contrat, Prompt, À faire ①–⑤, three Indices toward ⭐, `## Bandeau` (Déroulement opening « Tu exécutes `{prefix}-plan` sur {ticket}, tel quel : rien à construire. », Brief), `## Améliorer` ⭐⭐ and ⭐⭐⭐. Validate: `npx vitest run tools/content.test.ts && ! sed '/^## Améliorer/,$d' steps/05-unknowns.md | grep -n -i 'release-notes\|currentVersion\|blind\|angle mort\|subagent'`
- [x] 3.2 Write `rubrics/05.md` (D4): two quality questions with quotes; touch = the quoted evidence instruction (`path:line` + test coverage) from `<p>-plan` or its agent; no session rule. Validate: `npx vitest run tools/content.test.ts`
- [x] 3.3 Update `solutions/notes/step-5.md`: the ⭐ run, then the blind spot subagent and its `[OPEN]` rule, then the evidence format; add the article's title and URL. Validate: `npm run solutions:check -- --factory-only`

## 4. 🔍 achievement

- [x] 4.1 Add the landmine fact to `gateFacts`/`recordGate` and the `landmine` predicate (D5); add 🔍 Chasseur d'angles morts to `achievements.json` and drop « boss compris » from 🥋. Tests in `tools/scoring.test.ts`: first PASS with an `[OPEN]` on `release-notes` awards 🔍; a `[DECIDED]` mention does not; a FAIL does not. Validate: `npx vitest run tools/scoring.test.ts`

## 5. Step 5 evals

- [x] 5.1 Add `levels` and `runOnly` to `StepEvals`; skip the build for a run-only level and report it; let `installDrafts` replace the step's own skill only when the base had it, and install `skill-draft/agents/*.md` into `.claude/agents/`; add the agent line to the build prompt (D6). Tests in `evals/evals.test.ts`: run-only level builds nothing; `ev-plan` replaced at step 5 and still kept at steps 1–4; a drafted agent installed. Validate: `npx vitest run evals`
- [x] 5.2 Write `evals/steps/05.ts` (D6: base step 4 rescued, `install`, levels, `runOnly`, expects, the eight broken copies and the allowed copy) and run the broken evals. Validate: `npm run evals -- --step 5 --only broken`
- [x] 5.3 Golden round on Opus, once: contract (run-only) → ⭐, improve → ⭐⭐, pasted → ⭐⭐⭐. Re-run only red levels after a fix, one more round at most, else report to the author. Record the table in `feedback/step-5.md`. Validate: `npm run evals -- --step 5 --only participants`
- [x] 5.4 Only if gate 05 or the checker fails on `states/step-5`: rebuild from step 5 and re-check. Validate: `npm run solutions:build -- --from 5 && npm run solutions:check`

## 6. Roadmap

- [x] 6.1 Update the design doc §5.5, §7 and §8.2 and the roadmap in `openspec/config.yaml` (D7): step 5 is the last checked step, the bonus is a retro skill built in `add-bonus-retro`, the boss and ⚡ Speedrun are dropped. Validate: `grep -n 'add-bonus-retro' ../openspec/config.yaml ../docs/superpowers/specs/2026-10-04-sdd-dojo-design.md`

## 7. Hand-off to the author

- [x] 7.1 Generate every step 5 panel for review. Validate: `npm run dojo -- screens --content . --step 5 && test -s .dojo/panels-step-5.txt`
- [x] 7.2 Write `feedback/step-5.md`: how to start (continue from step 4, or rescue step 4); what to try and expect: no commit screen; `/dp-plan T2` as is → ⭐ (🔍 if the plan already asks about `release-notes`); the ⭐⭐ reveal; delete `t2-…` and replan with a blind spot subagent → ⭐⭐; evidence → ⭐⭐⭐; a plan hardcoded to T1 and hint 3; rescue of step 5; ➡️ after step 5 ends the journey. Add the eval table and an empty **Feedback** section. Validate: `grep -q '^## Feedback' ../feedback/step-5.md`
- [x] 7.3 Run the full suite, the band check and the reference checker. Validate: `npm test && npm run band:check && npm run solutions:check`
- [x] 7.4 The author plays step 5 on the band from `feedback/step-5.md` and reviews `.dojo/panels-step-5.txt`. Iterate on their feedback until they declare the step done. Validate: author sign-off recorded in `feedback/step-5.md`

## Workflow follow-up

- Commit on branch `add-step-5-unknowns` with the WeScale address, then archive the change.
- Update the SDD Dojo status memory: step 5 done, next `add-bonus-retro` (the retro skill:
  corrections in one sandbox session → changes to the `<p>-*` skills, after perso-retro).
