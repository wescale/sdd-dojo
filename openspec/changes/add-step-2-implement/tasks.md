# Tasks

Commands run from `dojo/` unless stated otherwise.

## 1. Checks before building

- [x] 1.1 Check that `states/step-2`, with `ref-implement` installed, passes the reference checker before anything changes, and that `ref-implement` still stops on `[OPEN]`, ticks the boxes, and writes `notes.md` with `## Deviations`. Validate: `npm run solutions:check`
- [x] 1.2 Find the `@vitest/coverage-v8` version that matches the template's vitest 4 (its peer range), and check that `npm ci && npm run test:coverage` works in a scratch copy of the template before the change is made. Validate: `npm view @vitest/coverage-v8 peerDependencies`

## 2. Template: factory out of git, coverage

- [x] 2.1 In `sandbox-template/`, add `.claude/skills/`, `.claude/agents/` and `coverage/` to `.gitignore`, the pinned `@vitest/coverage-v8`, the `test:coverage` script, and the coverage config in `vitest.config.ts`. Regenerate the lockfile with `npx npm@11 install` (D5). Validate: `D=$(mktemp -d) && rsync -a --exclude node_modules sandbox-template/ "$D/" && (cd "$D" && npm ci && npm test && npm run test:coverage)`
- [x] 2.2 Copy the template's `.gitignore`, `package.json`, `package-lock.json` and `vitest.config.ts` into every `solutions/states/step-N/` that holds them. Check that gate 00 and the acceptance self-test still pass. Validate: `npm run solutions:check && npm run selftest:acceptance && npx vitest run gates/00.test.ts`

## 3. Shared implement findings and gate 02

- [x] 3.1 Add `gates/lib/implement.ts` (`planCommit`, `implementFindings`, with `npmTestProblem` and the acceptance runner moved there, D3), with unit tests on temp git repos: plan commit found or root fallback, unticked box, tests changed (tracked and untracked), dirty paths without `*.mine/`, commits after the base. Validate: `npx vitest run gates/lib`
- [x] 3.2 Rewrite the implement part of `check-states.ts` to format `implementFindings`, keeping its ids, its English messages and its own `t1:notes` check. Validate: `npx vitest run solutions/tools && npm run solutions:check`
- [x] 3.3 Write `gates/02.ts` (D3 table, French messages; the acceptance message names the failing test titles) and `gates/02.test.ts`: step 2 rescued for `dp` passes, and each scenario of the dojo-step-implement gate requirements fails on its id. The test for a skill edited after the commit stays clean. Validate: `npx vitest run gates/02.test.ts`

## 4. Freeze and replay

- [x] 4.1 Write `tools/checkpoint.ts` (`planFreeze`, `applyFreeze` with the `.gitignore` top-up and an empty commit when the tree is clean, `planReplay` listing the untracked paths it will delete, `applyReplay` with `reset --hard` and `clean -fd -e '*.mine/'`) and `tools/checkpoint.test.ts`: freeze on a dirty and on a clean tree, then replay keeps an edited `.claude/skills/dp-implement/SKILL.md` and a `.mine/` folder, and unticks `tasks.md`. Validate: `npx vitest run tools/checkpoint.test.ts`
- [x] 4.2 Extend `progress.ts` (`Screen` `freeze | replay`, `planCommit` in the step record), `dojo.ts` (`advance` into a `freeze` step shows the freeze panel; commands `freeze-apply`, `replay-plan`, `replay-apply`; resume through `currentScreen`) and `panel.ts` (freeze and replay panels, the 🔄 Rejouer T1 button with hotkey `j` once `planCommit` is set, `argvOf`). Add the actions to the conductor skill's action table. Validate: `npx vitest run tools`

## 5. Step file format and Améliorer

- [x] 5.1 Extend `parseStep` with the optional `## Améliorer` (`### ⭐⭐`, `### ⭐⭐⭐`) and `freeze` (D6), with content tests: step 2 parses, Améliorer with only `### ⭐⭐` is reported, step 1 is unchanged, every band line of every step is ≤ 70 columns once filled for a 6-letter prefix. Validate: `npx vitest run tools/content.test.ts`
- [x] 5.2 Show the next star's Améliorer text on a PASS below ⭐⭐⭐, and every text from the next star on in the improve panel. Panel tests cover ⭐ and ⭐⭐ on step 2, and an unchanged step 1. Validate: `npx vitest run tools/panel.test.ts tools/screens.test.ts`

## 6. Step 2 content

- [x] 6.1 Write `steps/02-implement.md` (D2): Objectif, Contrat (one line per gate 02 check), the seed Prompt, À faire, three Indices, `## Bandeau` (Déroulement ①–⑤, Brief) and `## Améliorer`. Validate: `npx vitest run tools/content.test.ts`
- [x] 6.2 Write `rubrics/02.md` (D7: Q1 and Q2 with quotes, touch = own coding rule only with `notes.md` `## Deviations`, the examples and the non-examples of skill-creator practices). Validate: `npx vitest run tools/content.test.ts`
- [x] 6.3 Update `solutions/notes/step-2.md` (the rescue note) so it names the ⭐⭐ and ⭐⭐⭐ habits in the new terms (explicit `[OPEN]` stop, scenario coverage, deviations). If the reference skill lacks the scenario coverage check, add it to `ref-implement` and re-run task 1.1's check. Validate: `npm run solutions:check`

## 7. Eval harness and step 2 input

- [x] 7.1 Extend `evals/lib.ts` and `evals/run.ts` (D8): the four levels, the contract level from the band Brief, the improve and own levels from `## Améliorer`, per-step `expect`, `variants`, and the freeze in `makeSandbox` for a `freeze` step. Add unit tests for `buildPrompt` on steps 1 and 2 and for the default expectations, and update `evals/README.md`. Validate: `npx vitest run evals && npm run evals -- --step 1 --only broken`
- [x] 7.2 Write `evals/steps/02.ts` (D8: own rule, the `open-item` variant, the nine mutations) and run the broken evals without a model. Validate: `npm run evals -- --step 2 --only broken`

## 8. Step 2 eval loop (design §14)

- [x] 8.1 Run the full step 2 evals on Opus: seed → FAIL, contract → exactly ⭐, improve → ⭐⭐, own → ⭐⭐⭐, `open-item` unchanged, judge 3× equal, broken all FAIL. Fix the brief, the Améliorer texts, the gate or the rubric between rounds (non-examples from what skill-creator really wrote). Stop at the first all-green round (author's rule for this step), or report after round 3. Record each round in the eval table of `feedback/step-2.md`. Validate: `npm run evals -- --step 2`
- [x] 8.2 Only if a contract change makes gate 02 fail on `states/step-2`: rebuild from step 2 and re-check. Validate: `npm run solutions:build -- --from 2 && npm run solutions:check`

## 9. Hand-off to the author

- [x] 9.1 Generate every step 2 panel for review. Validate: `npm run dojo -- screens --content . --step 2 && test -s .dojo/panels-step-2.txt`
- [x] 9.2 Write `feedback/step-2.md`. It covers how to start (`npm run reset -- --yes`, setup, rescue or play step 1), then what to try with what to expect. The tries: freeze panel and its resume, pasted Brief → ⭐ with the ⭐⭐ text shown, ⭐ Améliorer, 🔄 Rejouer T1 keeping the skill, ⭐⭐ with an `[OPEN]` stop tried by hand, ⭐⭐⭐ with deviations and an own rule, hints, rescue of step 2, `/clear` + `/dojo`. Add the known limits, the eval table and an empty **Feedback** section. Validate: `grep -q '^## Feedback' ../feedback/step-2.md`
- [x] 9.3 Run the full suite, the band check and the reference checker before hand-off. Validate: `npm test && npm run band:check && npm run solutions:check`
- [x] 9.4 The author plays step 2 on the band from `feedback/step-2.md` and reviews `.dojo/panels-step-2.txt`. Iterate on their feedback until they declare the step done. Validate: author sign-off recorded in `feedback/step-2.md`
  - Author sign-off (2026-11-02): step 2 accepted after three play-throughs, recorded in `feedback/step-2.md`.

## Workflow follow-up

- Commit on branch `add-step-2-implement` (created from `add-dojo-band`), then archive the change.
- Update the SDD Dojo status memory: step 2 done, next `add-step-3-review`, which must not require `notes.md`.
