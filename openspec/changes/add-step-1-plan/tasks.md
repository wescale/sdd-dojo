# Tasks

Commands run from `dojo/` unless stated otherwise.

## 1. Checks before building

- [x] 1.1 On the current CLI, confirm the skill-creator install command (`/plugin install skill-creator@claude-plugins-official`) and where it records the install (`installed_plugins.json` key, `CLAUDE_CONFIG_DIR`). Record the result as a "Checked" note under D5 in design.md. Validate: `claude --version && claude plugin list 2>&1 | grep -i skill-creator`
- [x] 1.2 Check that `states/step-1` with `ref-plan` installed still passes the reference checker before anything changes. Validate: `npm run solutions:check`

## 2. Shared plan findings

- [x] 2.1 Add `gates/lib/plan.ts` with `planFindings(sandbox, folder, opts)` (D6), including the lone-line « nothing to decide » rule, with unit tests on the `gates/lib/fixtures/change/` fixtures plus a lone-line case and an unmarked-item case. Validate: `npx vitest run gates/lib`
- [x] 2.2 Rewrite `checkPlan` in `solutions/tools/check-states.ts` to format `planFindings`, keeping its ids and English messages. Validate: `npx vitest run solutions/tools && npm run solutions:check`

## 3. Setup step content and format

- [x] 3.1 Extend `parseStep` with `kind: setup` (four sections, D1) and add the content tests: a valid setup file parses, a missing `Vue d'ensemble` is reported. Validate: `npx vitest run tools/content.test.ts`
- [x] 3.2 Write `steps/00-setup.md` in French: Bienvenue (banner, 3 lines on what we build, Opus requirement), Installation, Vue d'ensemble (pipeline, two terminals, the ①–⑤ loop, §5.2), Comment ça marche. Validate: `npx vitest run tools/content.test.ts`

## 4. Gate 00

- [x] 4.1 Write `gates/00.ts` (D5: `sandbox`, `template`, `git`, `deps`, `tests`, `prefix`, `opus`, `skill-creator`, French messages, the install command in the skill-creator message) and `gates/00.test.ts` over temp sandboxes: a passing one built by copying the template and linking `node_modules`, then one break per check, with `CLAUDE_CONFIG_DIR` pointing at a fixture folder with and without skill-creator. Validate: `npx vitest run gates/00.test.ts`

## 5. Setup operation and screens

- [x] 5.1 Write `tools/setup.ts`: prefix validation and suggestion from `git config user.name` (D4), `planSetup` (new or existing sandbox) and `applySetup` (copy without `node_modules`, `npm ci`, git init and commit as `<p>`, stop on the first failing command and keep its last 15 lines), with `tools/setup.test.ts`: prefix rules, « Dmytro Podyachiy » → `dp`, plans for a new and an existing sandbox, an existing modified `src/app.ts` left unchanged, and one full apply into a temp folder (skipped when `DOJO_OFFLINE=1`) whose `git log` has one commit. Validate: `npx vitest run tools/setup.test.ts`
- [x] 5.2 Add `recordSetup` to `scoring.ts` and extend `Screen` with `setup | big-picture | how-it-works` (D3), with tests: a PASS records step 0 passed, belt ⚪, 0 stars, and no achievement; a later step 1 pass awards Premier sang. Validate: `npx vitest run tools/scoring.test.ts tools/progress.test.ts`
- [x] 5.3 Add the screens to `screens.ts` (welcome, prefix, setup plan for a new and an existing sandbox with the `rm -rf ../sandbox` line shown but not run, gate 00 result PASS and FAIL, big picture, how it works) and the commands to `dojo.ts` (`state` with no progress, `screen setup-prefix|big-picture|how-it-works`, `setup-plan`, `setup-apply`, `setup-check`, `advance` from step 0, resume through `currentScreen`), removing `NO_PROGRESS`. Cover them in `tools/screens.test.ts` and a dojo command test, including resume on a failed gate 00 with « revérifie » in the menu. Validate: `npx vitest run tools`

## 6. Conductor, hook, README

- [x] 6.1 Update `.claude/skills/dojo/SKILL.md` (D9): §1 welcome when there is no journey, parameterised actions `<action>:<arg>`, the setup actions, the free-field prefix rule and the « ⏳ J'installe ton sandbox… » line. Keep the skill short. Add a test that every action name the tool's menus emit appears in the skill's action table. Validate: `npx vitest run tools`
- [x] 6.2 Make `session-start.mjs` warn when `dojo/node_modules` is missing, and test it in `tools/hooks.test.ts`. Validate: `npx vitest run tools/hooks.test.ts`
- [x] 6.3 Write the root `README.md` in French (prerequisites: Node ≥ 20, git, Claude Code Teams, Opus, skill-creator, network for `npm ci`; start: `cd dojo && npm ci && claude`, then `/dojo`; restart: delete `sandbox/`). Update `dojo/tools/README.md` so the demo is started with `init --content fixtures/demo`. Validate: `test -f ../README.md && test ! -e ../CLAUDE.md && git -C .. status --short -- ':(top)' ':!dojo' ':!openspec' ':!feedback'` (only `README.md` is new at the root)

## 7. Step 1 content and gate 01

- [x] 7.1 Write `steps/01-plan.md` (D7): Objectif, the seven-line Contrat, the French seed Prompt, À faire, three Indices. Validate: `npx vitest run tools/content.test.ts`
- [x] 7.2 Write `gates/01.ts` over `planFindings`, with French messages (D6 table, uppercase `T1-` and duplicate-folder messages), and `gates/01.test.ts`: the rescued step 1 state for prefix `dp` passes, and the cases from the dojo-step-plan scenarios fail on the expected id. Validate: `npx vitest run gates/01.test.ts && npm run gate -- 1 ../sandbox dp; echo "exit $?"` (on a sandbox rescued to step 1)
- [x] 7.3 Write `rubrics/01.md` (D7: three yes/no quality questions with quoted evidence, own touch with examples and non-examples). Validate: `npx vitest run tools/content.test.ts`
- [x] 7.4 Write `evals/steps/01.ts` (D8: own rule and the eleven mutations) and run the broken evals without a model. Validate: `npm run evals -- --step 1 --only broken`

## 8. Step 1 eval loop (design §14)

- [x] 8.1 Run the full step 1 evals on Opus (seed → FAIL, contract → ≥ ⭐, own → ⭐⭐⭐, judge 3× equal, broken all FAIL). Fix the brief, gate or rubric between rounds. Stop after two all-green rounds in a row, or report to the author after round 3. Record each round in the eval table of `feedback/step-1.md`. Validate: `npm run evals -- --step 1`
- [x] 8.2 Only if a contract change makes gate 01 fail on `states/step-1`: rebuild from step 1 and re-check. Validate: `npm run solutions:build -- --from 1 && npm run solutions:check`

## 9. Hand-off to the author

- [x] 9.1 Generate the full screen text of steps 0 and 1 for review. Validate: `npm run dojo -- screens --content . && test -s .dojo/screens-step-1.txt`
- [x] 9.2 Write `feedback/step-1.md`: how to start from a fresh clone (README path, then `/dojo`), what to try (welcome, prefix, plan screen, ↩️ change prefix, setup, gate 00 with skill-creator hidden via `CLAUDE_CONFIG_DIR`, resume after a failed setup, big picture, step 1 brief, seed-only FAIL, contract PASS, own touch ⭐⭐⭐, hints, rescue, `/clear` + `/dojo`), what to expect, known limits, the eval table, and an empty **Feedback** section. Validate: `grep -q '^## Feedback' ../feedback/step-1.md`
- [x] 9.3 Run the full suite and the reference checker before hand-off. Validate: `npm test && npm run solutions:check`
- [x] 9.4 (moved to add-dojo-band: the UI changes, the play-through happens there) The author plays steps 0 and 1 from `feedback/step-1.md` and reviews every screen in `.dojo/screens-step-1.txt`. Iterate on their feedback until they declare the step done. Validate: author sign-off recorded in `feedback/step-1.md`

## Workflow follow-up

- Commit on an `add-step-1-plan` branch (not on main), then archive the change.
- Update the SDD Dojo status memory: step 1 done, next `add-step-2-implement`.
