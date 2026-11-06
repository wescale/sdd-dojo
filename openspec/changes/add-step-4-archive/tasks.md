# Tasks

Commands run from `dojo/` unless stated otherwise. Before editing: `ListAgents` and `git status`
(parallel sessions), then branch `add-step-4-archive` from `main`.

## 1. Checks before building

- [x] 1.1 Check that `states/step-4` passes the reference checker, and that `ref-archive` and `states/step-4` need no `notes.md` (the archived T1 folder without it still passes, only step 2's `t1:notes` may fail). Validate: `npm run solutions:check`

## 2. Freeze and replay at step 4

- [x] 2.1 Make step 4's freeze commit `dojo: review T1` (phase from step 3's skill) and the gate base lookup review → implement → plan → root (D3). Tests: entering step 4 plans `dojo: review T1`; replay at step 4 after an archive brings `.sdd/changes/t1-*` back, removes `.sdd/archive/` and `.sdd/specs/` added since, and keeps `.claude/skills/dp-archive/` and an edited `dp-plan`. Validate: `npx vitest run tools gates/lib`

## 3. Gate 04

- [x] 3.1 Write `gates/04.ts` (D2 table, French messages, no `npm test`) and `gates/04.test.ts`: step 4 rescued for `dp` passes, also without `notes.md` and without `.sdd/specs/`; each scenario of the dojo-step-archive gate requirements fails on its id (copied not moved, no date, slug changed, `spec-delta.md` missing, moved not committed, dirty tree, no description). Validate: `npx vitest run gates/04.test.ts`

## 4. Step 4 content

- [x] 4.1 Write `steps/04-archive.md` from D1: Objectif, Contrat, Prompt, À faire ①–⑤, three Indices toward ⭐, `## Bandeau` (Déroulement opening « Tu construis `{prefix}-archive` : … », Brief), `## Améliorer` ⭐⭐ and ⭐⭐⭐; no `specs`/`Domain` before `## Améliorer`. Validate: `npx vitest run tools/content.test.ts && ! sed '/^## Améliorer/,$d' steps/04-archive.md | grep -n -i 'specs\|domain'`
- [x] 4.2 Write `rubrics/04.md` (D4): two quality questions with quotes and the list of titles found; touch = the quoted `<p>-plan` line reading `.sdd/specs/`, no session rule, reference and Améliorer lines count; tell the judge to read `.claude/skills/<p>-plan/`. Validate: `npx vitest run tools/content.test.ts`
- [x] 4.3 Rewrite `solutions/notes/step-4.md` in the new terms (D7: move/date/commit, then living spec, then plan reading it; no `notes.md`). Validate: `npm run solutions:check`

## 5. Step 4 evals

- [x] 5.1 Add the optional `prepare` hook to `StepEvals`/`makeSandbox`, and let the harness install every drafted `skill-draft/ev-*` folder, replacing a non-step skill (D6); build prompt line for another skill. Tests in `evals/evals.test.ts`: two drafted folders both installed, `ev-plan` replaced, the step's own skill behaviour unchanged. Validate: `npx vitest run evals`
- [x] 5.2 Write `evals/steps/04.ts` (D6: base step 3 rescued, `prepare` stripping `.sdd/specs` from `ev-plan`, expects, the seven broken copies and the positive copy without `notes.md`) and run the broken evals. Validate: `npm run evals -- --step 4 --only broken`
- [x] 5.3 Golden round on Opus, once: seed → FAIL, contract → ⭐ or ⭐⭐, improve → ⭐⭐, pasted → ⭐⭐⭐. Re-run only red levels after a fix, one more round at most, else report to the author. Record the table in `feedback/step-4.md`. Validate: `npm run evals -- --step 4 --only participants --levels seed,contract,improve,pasted`
- [x] 5.4 Only if gate 04 or the checker fails on `states/step-4`: rebuild from step 4 and re-check. Validate: `npm run solutions:build -- --from 4 && npm run solutions:check`

## 6. Hand-off to the author

- [x] 6.1 Generate every step 4 panel for review. Validate: `npm run dojo -- screens --content . --step 4 && test -s .dojo/panels-step-4.txt`
- [x] 6.2 Write `feedback/step-4.md`: how to start (continue from step 3, or rescue step 3); what to try and expect: freeze panel `dojo: review T1`; pasted Brief → ⭐ (or ⭐⭐ if the spec is guessed) with the ⭐⭐ text; 🔄 Rejouer T1 keeping the skills; ⭐⭐ with the living spec; ⭐⭐⭐ by editing `<p>-plan` (and the rescued-plan shortcut); a change without `notes.md`; hints; rescue of step 4. Add the eval table and an empty **Feedback** section. Validate: `grep -q '^## Feedback' ../feedback/step-4.md`
- [x] 6.3 Run the full suite, the band check and the reference checker. Validate: `npm test && npm run band:check && npm run solutions:check`
- [x] 6.4 The author plays step 4 on the band from `feedback/step-4.md` and reviews `.dojo/panels-step-4.txt`. Iterate on their feedback until they declare the step done. Validate: author sign-off recorded in `feedback/step-4.md`

## Workflow follow-up

- Commit on branch `add-step-4-archive` with the WeScale address, then archive the change.
- Update the SDD Dojo status memory: step 4 done, next `add-step-5-unknowns`.
