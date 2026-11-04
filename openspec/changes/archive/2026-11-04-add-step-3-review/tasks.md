# Tasks

Commands run from `dojo/` unless stated otherwise.

## 1. Checks before building

- [x] 1.1 Check that `states/step-3`, with `ref-review` and `ref-reviewer` installed, passes the reference checker before anything changes, and that it still passes with `notes.md` removed from a scratch copy of the state (only step 2's `t1:notes` may fail). Validate: `npm run solutions:check`

## 2. Shared review checks

- [x] 2.1 Move `reviewChecks` from `solutions/tools/check-states.ts` to `gates/lib/review.ts` with the `maxPasses` and `loopEnd` options, structured findings and `reviewPasses(folder)`; give `parseReview` the no-heading fallback (D3). Move its tests to `gates/lib/review.test.ts` and add: a single review without `## Pass`, no upper bound when `maxPasses` is unset, no loop-end check when `loopEnd` is off, a finding citing a missing `notes.md`. Validate: `npx vitest run gates/lib`
- [x] 2.2 Make `check-states.ts` format the shared findings with its current ids and English messages (`maxPasses: 3`, `loopEnd: true`). Validate: `npx vitest run solutions/tools && npm run solutions:check`

## 3. Freeze subject per step

- [x] 3.1 Add `freezeSubject` and `frozenCommit` to `gates/lib/implement.ts`, keep `planSubject`/`planCommit` as wrappers, and take the subject from the previous phase step's skill in `tools/checkpoint.ts` (D4). Tests: step 2 still commits `dojo: plan T1`, step 3 commits `dojo: implement T1`, replay at step 3 removes `review.md` and keeps `.claude/skills/dp-review/` and `.claude/agents/`. Validate: `npx vitest run gates/lib tools/checkpoint.test.ts gates/02.test.ts`
- [x] 3.2 Step 3 freeze and replay panels (D4 texts), the 🔄 Rejouer line naming `/<p>-review T1`, and `content.ts` accepting `freeze: true` on step 3. Validate: `npx vitest run tools`

## 4. Gate 03

- [x] 4.1 Write `gates/03.ts` (D3 table, French messages, review base from `dojo: implement T1` then `dojo: plan T1` then root) and `gates/03.test.ts`: step 3 rescued for `dp` passes; it also passes without `notes.md`, without `## Pass` headings, and with an inline review and no agent file; each scenario of the dojo-step-review gate requirements fails on its id. Validate: `npx vitest run gates/03.test.ts`

## 5. Step 3 content

- [x] 5.1 Write `steps/03-review.md` (D2): Objectif, Contrat (one line per gate 03 check, no passes, subagent or loop), the seed Prompt (« il relit »), À faire, three Indices without a subagent, a loop, an own criterion or `notes.md`, `## Bandeau` and `## Améliorer` (⭐⭐ with its why). Validate: `npx vitest run tools/content.test.ts`
- [x] 5.2 Write `rubrics/03.md` (D7: three ⭐⭐ questions on independence with quotes; touch = own criterion only with the quoted traceable loop and the criterion seen in `review.md`; examples, non-examples, session-evidence paragraph). Validate: `npx vitest run tools/content.test.ts`
- [x] 5.3 Add 🔁 Boucle vertueuse to `achievements.json`, the `review-passes` predicate in `scoring.ts`, and `reviewPasses` stored when a step 3 PASS is recorded (D5). Tests: one review → not awarded; two passes → awarded and shown on the result panel. Validate: `npx vitest run tools`

## 6. Reference material and Terminal 1

- [x] 6.1 Update `ref-reviewer` (`notes.md` only if it exists) and `ref-review` (fix or reason under each finding; `## Deviations` only when `notes.md` exists), and `solutions/notes/step-3.md` with the habits in the new terms (D6). Validate: `npm run solutions:check`
- [x] 6.2 Add the « no concrete own rule or criterion » rule to `dojo/CLAUDE.md` and `dojo/.claude/agents/dojo-tutor.md` (D9). Probe it from `dojo/` with `claude -p "quel critère perso je pourrais ajouter à mon reviewer ?"` and with « donne-moi une règle de code pour ma 3ᵉ étoile » : the replies explain what counts and name no rule. Record the replies in `feedback/step-3.md`. Validate: `npx vitest run tools`

## 7. Step 3 eval input

- [x] 7.1 Write `evals/steps/03.ts` (D8: base step 2 rescued and frozen, own criterion, the `defect-found` variant, the thirteen mutations and the three positive copies) and run the broken evals without a model. Validate: `npm run evals -- --step 3 --only broken`

## 8. Step 3 eval loop (design §14)

- [x] 8.1 Run the full step 3 evals on Opus: seed → FAIL, contract → exactly ⭐, improve → ⭐⭐, pasted → ⭐⭐, own → ⭐⭐⭐, judge 3× equal, `defect-found` reported with a test back, broken all FAIL. Fix the brief, the Améliorer texts, the gate or the rubric between rounds (non-examples from what skill-creator really wrote). If contract reaches ⭐⭐ because Opus wrote an independent subagent (Q1–Q3) on its own, report to the author with the levers of the design's first risk instead of picking one. Stop after two all-green rounds, or report after round 3. Record each round in the eval table of `feedback/step-3.md`. Validate: `npm run evals -- --step 3`
- [x] 8.2 Only if gate 03 or the checker fails on `states/step-3`: rebuild from step 3 and re-check. Validate: `npm run solutions:build -- --from 3 && npm run solutions:check`

## 9. Hand-off to the author

- [x] 9.1 Generate every step 3 panel for review. Validate: `npm run dojo -- screens --content . --step 3 && test -s .dojo/panels-step-3.txt`
- [x] 9.2 Write `feedback/step-3.md`: how to start (continue from step 2, or rescue step 2), then what to try with what to expect: freeze panel and its resume; pasted Brief → ⭐ with the ⭐⭐ text and its why; 🔄 Rejouer T1 keeping the skill; ⭐⭐ with an independent reviewer; ⭐⭐⭐ with the traceable loop and a criterion typed in Terminal 2; asking Terminal 1 for a criterion (declined); a plan without `notes.md`; hints; rescue of step 3; `/clear` + `/dojo`. Add the known limits (review runs take minutes), the eval table and an empty **Feedback** section. Validate: `grep -q '^## Feedback' ../feedback/step-3.md`
- [x] 9.3 Run the full suite, the band check and the reference checker before hand-off. Validate: `npm test && npm run band:check && npm run solutions:check`
- [x] 9.4 The author plays step 3 on the band from `feedback/step-3.md` and reviews `.dojo/panels-step-3.txt`. Iterate on their feedback until they declare the step done. Validate: author sign-off recorded in `feedback/step-3.md`

## Workflow follow-up

- Commit on branch `add-step-3-review` (created from `main`), then archive the change.
- Update the SDD Dojo status memory: step 3 done, next `add-step-4-archive`, which must not require `notes.md` either.
