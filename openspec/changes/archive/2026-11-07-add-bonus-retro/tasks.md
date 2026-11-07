# Tasks

Commands run from `dojo/` unless stated otherwise. Before editing: `ListAgents` and `git status`
(parallel sessions), then branch `add-bonus-retro` from `main`. No evals and no judge run: the
bonus is not checked.

## 1. Bonus steps in the dojo tool

- [x] 1.1 `content.ts`: a `bonus: true` step may omit `## Contrat` (`contrat: []`) and the `- ` lines of `### Brief`, keeping its goal line; a non-bonus step without Contrat still fails (D2). Tests in `tools/content.test.ts`. Validate: `npx vitest run tools/content.test.ts`
- [x] 1.2 `scoring.ts`: `advance` leaves a bonus step without a pass; `gateProblem` refuses it; `allPassed` and `no-help-all` skip bonus steps. Tests in `tools/scoring.test.ts`: 🥋 on step 5's result with a bonus step ahead; hints on the bonus keep 🧘; the belt stays 🟤 after 🏁. Validate: `npx vitest run tools/scoring.test.ts tools/progress.test.ts`
- [x] 1.3 `screens.ts`, `panel.ts`, `dojo.ts`: no « Ce que le gate vérifiera » without a contract; the bonus menu (🏁 Terminer le parcours → `advance`, 🤔 Un indice, 📜 Revoir la consigne) with short labels; `context` and the rescue plan refuse a bonus step; the score card and the progress tab treat the bonus as in D2. Tests in `tools/screens.test.ts` and `tools/panel.test.ts` on the demo content plus a bonus fixture step. Validate: `npx vitest run tools`
- [x] 1.4 Check that the `dojo` skill relays a `DojoError` from `context` on `/dojo gate` without dispatching anything else; adjust `.claude/skills/dojo/SKILL.md` only if it does not. Validate: `grep -n 'context' .claude/skills/dojo/SKILL.md`
- [x] 1.5 `gallery.ts`: for a bonus step, render its brief, a hint and the end screen reached through 🏁. Validate: `npx vitest run tools/screens.test.ts`

## 2. Bonus content

- [x] 2.1 Write `steps/06-retro.md` from D1 (frontmatter, Objectif with the Pocock URL, Prompt, À faire ①–⑤, three Indices, `## Bandeau` Déroulement and Brief), no Contrat, no Améliorer; every band line at most 70 columns. Validate: `npx vitest run tools/content.test.ts && npm run dojo -- screens --content . --step 6 && test -s .dojo/panels-step-6.txt`

## 3. Remove the boss

- [x] 3.1 Delete `solutions/skills/ref-auto/`, `solutions/notes/step-6.md`, `solutions/states/step-6/`; drop step 6 from `manifest.json`, `tools/build-states.ts` (and the `/ref-auto` resume) and `states/build-log.json`; `check-states.ts` to steps 1–5 with no T3 suite (+ its test) (D3). Validate: `npx vitest run solutions && npm run solutions:check -- --factory-only`
- [x] 3.2 Delete `sandbox-template/backlog/T3.md` and `states/step-{1..5}/backlog/T3.md`; delete the demo fixture's `T3.md` only if its tests compare it with the template. Validate: `npm run solutions:check && ! find sandbox-template solutions -name T3.md | grep .`
- [x] 3.3 Delete `gates/acceptance/t3.acceptance.test.ts` and `reference/t3.patch`; T1-only `selftest.ts`, acceptance README and `gates/lib/implement.ts` suite type. Validate: `npm run selftest:acceptance && npx vitest run gates`
- [x] 3.4 `steps/00-setup.md`: Vue d'ensemble ends « et ★ en bonus, ta retro »; L'app et les tickets lists T1 and T2 only; `solutions/notes/step-4.md` drops « (voir le boss, T3) »; update the T1/T2/T3 assertions in `tools/panel.test.ts` and `tools/content.test.ts`. Validate: `npx vitest run tools && ! grep -rn -i 'boss' steps solutions/notes`

## 4. Docs

- [x] 4.1 Update the design doc (§1, §2, §4, §6, §7, §13, §14), `tools/README.md` (bonus key) and `solutions/README.md` (states and notes 1–5, no `ref-auto`) per D5. Validate: `! grep -n -i 'boss\|ref-auto\|step-6' ../docs/superpowers/specs/2026-10-04-sdd-dojo-design.md tools/README.md solutions/README.md`
- [x] 4.2 After archive, hand-edit the Purpose of `openspec/specs/catalog-backlog/spec.md` (two tickets) and `openspec/specs/ticket-acceptance/spec.md` (T1 only, step 2 gate) (D3). Validate: `! grep -n 'T3' ../openspec/specs/catalog-backlog/spec.md ../openspec/specs/ticket-acceptance/spec.md`

## 5. Hand-off to the author

- [x] 5.1 Write `feedback/bonus-retro.md`: how to reach the bonus (continue from step 5, or rescue step 5 then ➡️); what to try and expect (brief with no ✅ and no 🛟, `/dojo gate` refused, build `dp-retro`, a session with corrections, `/dp-retro` table, pick and apply, 🏁 → end screen with steps 1–5 only, belt 🟤, `/dojo` keeps the end); the setup panels without T3; an empty **Feedback** section. Validate: `grep -q '^## Feedback' ../feedback/bonus-retro.md`
- [x] 5.2 Run the full suite, the band check and the reference checker. Validate: `npm test && npm run band:check && npm run solutions:check`
- [x] 5.3 The author plays the bonus from `feedback/bonus-retro.md` and reviews `.dojo/panels-step-6.txt`; iterate on the feedback, then commit and archive. Validate: `grep -q -i 'sign' ../feedback/bonus-retro.md`
