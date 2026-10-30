# Tasks

## 1. Groundwork and platform checks

- [x] 1.1 Move `solutions/tools/lib.ts` and its parser tests to `dojo/gates/lib/`, update imports in `check-states.ts` and `build-states.ts`, and add a `.mine/` exclusion to the shared file walker: `cd dojo && npx vitest run solutions/tools gates/lib && npm run solutions:check`
- [x] 1.2 Add `dojo/.dojo/` and `dojo/evals/reports/` to `.gitignore`, and npm scripts `test` (vitest over `gates/`, `tools/`, `evals/`, `solutions/tools`), `gate`, `dojo` and `evals` to `dojo/package.json`: `cd dojo && npm test`
- [x] 1.3 Check against current Claude Code docs (and a throwaway session in `dojo/`) the settings keys for `statusLine`, `hooks.SessionStart`, `permissions.allow/deny`, `additionalDirectories`, whether deny rules bind subagents, whether a heredoc `npx tsx tools/dojo.ts record-gate` call matches the allow rule, and the headless agent entry point (prompt dispatch vs `claude --agent`). Record the answers in design.md D7, D8 and D11 (amend if they differ): the throwaway session shows a denied `Read solutions/README.md`

## 2. Gate runner and demo fixture

- [x] 2.1 Write `gates/run.ts` (`<step> <sandbox> <prefix> [--content <root>]` → `{ step, verdict, checks }` or `{ error }`, exit 0/1/2) and the `Check`/`GateModule` types in `gates/lib/`, with unit tests for PASS, FAIL, missing module and a throwing check: `cd dojo && npx vitest run gates`
- [x] 2.2 Create `fixtures/demo/`: `steps/99-demo.md` (French brief, contract, English seed, 3 hints), `gates/99.ts` (note file exists, title on line 1, `## Risques` with ≥ 2 items, skill frontmatter), `rubrics/99.md`, `solutions/skills/ref-note/SKILL.md`, `solutions/states/step-99/` and `manifest.json`, and `backlog/` content in the state's base. Verify that the gate passes on the demo state and fails on the template: `cd dojo && npx vitest run gates/demo.test.ts`
- [x] 2.3 Write `.claude/agents/dojo-gate.md` (`model: opus`, Bash/Read/Grep/Glob; runs the runner, judges only on PASS against `## Qualité` / `## Touche perso` with the step's seed and contract, quotes the touch, French coaching, JSON only, no stars), and read it against spec dojo-gates: one manual dispatch on the demo state returns JSON with `verdict`, `checks` and `judge` and no stars (formal validation comes with `validate-gate` in 3.3)

## 3. Dojo tool: progress, scoring, screens

- [x] 3.1 Implement the step file and rubric parsers with format validation, plus a test that every `steps/*.md` and `fixtures/*/steps/*.md` parses: `cd dojo && npx vitest run tools/content.test.ts`
- [x] 3.2 Implement `progress.json` (shape of design D5, atomic write, `init`, `state`), with tests for resume fields and interrupted writes: `cd dojo && npx vitest run tools/progress.test.ts`
- [x] 3.3 Implement `record-gate` (shape validation, verdict cross-check against a fresh runner run, stars 0–3, best kept while current, attempts) and `validate-gate`, with tests for touch-without-quality, agent-claims-PASS and the worse retry: `cd dojo && npx vitest run tools/gate-record.test.ts`
- [x] 3.4 Implement belts, `hint` (1→2→3→3, counter, no star change), `advance` (freeze earlier steps), and `achievements.json` with the engine and the generic predicates (`first-pass`, `upgrade-to-3`, `no-help-all`, `all-passed`), with tests for 🩸 awarded once and ♻️ on 2→3: `cd dojo && npx vitest run tools/scoring.test.ts`
- [x] 3.5 Implement `screen` for brief, menu, gate-result (PASS ⭐/⭐⭐/⭐⭐⭐, FAIL, judge dropped), hint, progression and end screens, returning `{ text, menu }` with `{prefix}`/`{ticket}` filled in and French copy, with snapshot tests from fixture progress files: `cd dojo && npx vitest run tools/screens.test.ts`
- [x] 3.6 Add `npm run dojo -- screens --all --content fixtures/demo`, which renders every demo screen into one file for the author's brief review: the command writes `dojo/.dojo/screens-demo.txt`

## 4. Rescue

- [x] 4.1 Implement `rescue-plan <step>` (tree + exact commands, no writes) and `rescue-apply <step>` per design D6 (rename `ref-`→`<p>-`, components to `.mine/step-N/`, rsync `--backup-dir`, `.git/info/exclude`, commit, record 🛟 ⭐). Test on temp sandboxes built from the real manifest and states: step-5 rescue for `dp` (no `ref-` left, `dp-blindspot` present), participant skill and `.sdd` files preserved under `.mine/`, clean `git status`, plan makes no changes, already-passed step drops to ⭐: `cd dojo && npx vitest run tools/rescue.test.ts`
- [x] 4.2 Implement the `rescue-note <step>` output (reads `solutions/notes/step-N.md` for the conductor, which cannot read solutions itself) and verify that it prints the step-1 note: `cd dojo && npm run dojo -- rescue-note 1`

## 5. Conductor session

- [x] 5.1 Write `dojo/.claude/settings.json` (Opus, statusline, SessionStart hook, allow tool and runner, deny reads on `solutions/**` and `gates/acceptance/**`, `additionalDirectories: ["../sandbox"]`) using the keys confirmed in 1.3: `cd dojo && node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"`
- [x] 5.2 Write `hooks/statusline.sh` + `statusline.mjs` and `hooks/session-start.sh` per design D8, with tests feeding stdin JSON (Opus, Sonnet, no progress): `cd dojo && npx vitest run tools/hooks.test.ts`
- [x] 5.3 Write `.claude/agents/dojo-tutor.md` (`model: opus`, Read/Grep/Glob, sandbox only, no-solution rule, ≤ 15 lines, `.mine/` vs installed comparison mode)
- [x] 5.4 Write `.claude/skills/dojo/SKILL.md`: resume via `state`, print `text` verbatim, one `AskUserQuestion` per `menu` (question ends with « (…ou pose-moi une question) »), action dispatch (gate → `dojo-gate` → `record-gate`; hint; rescue-plan → confirm → rescue-apply → note → optional tutor comparison; advance; progression), inline concept answers vs `dojo-tutor`, solution-policy wording, same menu after any question. With no progress file, say that setup arrives with step 1 and show the demo `init` command
- [x] 5.5 Document the tool, file formats, runner and demo in `dojo/tools/README.md` (English, for authors) and verify that its demo commands run as written: `cd dojo && npm run dojo -- init --content fixtures/demo --prefix dp && npm run dojo -- state`

## 6. Eval harness

- [x] 6.1 Implement `evals/run.ts` and the per-step input type (`base`, `ticket`, `ownRule`, `broken`), the temp sandbox outside the repo (template copy + `git init` + `npm ci` when needed), the report JSON and table, and exit codes, with unit tests for report aggregation and for the sandbox path being outside the repo: `cd dojo && npx vitest run evals`
- [x] 6.2 Implement broken-state evals (mutations applied to a copy, runner must FAIL with the named check) and `evals/steps/99.ts` with ≥ 3 demo mutations, also run as a vitest case: `cd dojo && npm run evals -- --step 99 --content fixtures/demo --only broken`
- [x] 6.3 Implement participant evals (build the skill via `claude -p` at three levels from the parsed seed and contract, run the skill on the ticket, then gate through `dojo-gate` and `record-gate` validation) and the 3× judge eval: `cd dojo && npm run evals -- --step 99 --content fixtures/demo`
- [x] 6.4 Run the full demo eval loop per design §14 (max 3 rounds, stop after two all-green rounds), fixing the demo step, gate, rubric or agent between rounds. If still red after round 3, write up what fails for the author: the last report is all green, or the failures are written up
- [x] 6.5 Document the harness and the per-step input file in `dojo/evals/README.md` and verify that the documented broken-only command runs as written: `cd dojo && npm run evals -- --step 99 --content fixtures/demo --only broken`

## 7. Integration and author acceptance

- [x] 7.1 Run the whole automated suite and the reference check: `cd dojo && npm test && npm run solutions:check`
- [x] 7.2 Check that nothing was added at the repo root and that a `claude` session started in a sandbox copy outside `dojo/` sees no dojo skill or agent: `git status --short | grep -v ' dojo/\| openspec/\| \.gitignore$\| feedback/'` prints nothing
- [x] 7.3 Write the author's test note in `feedback/foundations.md` (how to start: copy the template to `../sandbox`, `init` the demo; what to try: brief, question, hint ×4, seed-only gate FAIL, contract gate, own-rule upgrade (♻️), `/clear` and resume, rescue with confirmation and comparison, statusline with a model switch; what to expect), plus `.dojo/screens-demo.txt` with every screen's full text for review
- [x] 7.4 Author plays the demo and reviews every screen. Iterate on `feedback/foundations.md` until the author declares foundations done

## Workflow follow-up

- Commit on a `add-foundations` branch once the author accepts, then archive the change.
- Update the `sdd-dojo-status` memory: next is `add-step-1-plan` (setup screen, gates 00/01, rubric 01, step-1 evals).
