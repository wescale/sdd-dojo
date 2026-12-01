# Tasks

Work on a branch `add-self-guided-intro` from main, in the main checkout (check `ListAgents` and
`git status` first). Full `npm test` fails one reset test while `sandbox/` is non-empty: run it in
a clean worktree, or with an empty `sandbox/`.

## 1. Plans check (no edit yet)

- [x] 1.1 Check in Anthropic's docs (help center / Claude Code docs, via the `claude-code-guide` agent) which plans give Claude Code with Opus: Pro, Max, Teams (standard and premium seats). Record the answer with its source in a short note at the top of design D5, then ask the author for the go on the README wording (Teams, Pro or Max, or Teams or Max) before group 4

## 2. Intro panels in the dojo

- [x] 2.1 `dojo/steps/00-setup.md`: add `### Pourquoi le SDD`, `### Tes skills`, `### skill-creator` under `## Bandeau` with the text of design D1 (after the author's edits, if any), and set `minutes: 8` (D7); verify `cd dojo && npm test -- content`
- [x] 2.2 `dojo/tools/content.ts`: parse the three subsections into `setup.band.intro` and report a missing one as a format problem naming the file and subsection (D4); test the missing-`### Tes skills` case in `tools/content.test.ts`; verify `cd dojo && npm test -- content`
- [x] 2.3 `progress.ts` (`Screen`), `screens.ts` (three screens, `SetupAction`, `DESCRIPTIONS`, step 0 branch of `currentScreen`, setup result's ➡️ Suite → `intro-sdd`), `panel.ts` (three panels, `HOTKEY`, `argvOf`, the `skip-intro` action run as `screen big-picture` with hotkey `n`), `dojo.ts` (`screen` command: guard, map, error message), per design D3; verify `cd dojo && npm test`
- [x] 2.4 `tools/setup-flow.test.ts`: passed setup → `intro-sdd` → `intro-skills` → `intro-skill-creator` → `big-picture`; ⏭ Passer l'intro from `intro-sdd` lands on `big-picture` with nothing else changed in `progress.json`; `state` resumes on `intro-skills`; an intro screen before gate 00 passes is refused and leaves `progress.json` unchanged; verify `cd dojo && npm test -- setup-flow`
- [x] 2.5 `tools/panel.test.ts`: button runs for the three screens and `skip-intro`; only `intro-sdd` has the skip; `gallery.ts` gets the three shots so the ≤ 70 columns and one-hotkey-per-button checks cover them; the band text names no deck, talk or facilitator, no `release-notes`; verify `cd dojo && npm test -- panel`
- [x] 2.6 Panels from the big picture on unchanged: existing snapshots in `tools/__snapshots__/` pass without update, and a diff of the gallery files written by `npm run dojo -- screens --content . --step 1` before/after shows only the setup result's next action and the three new screens (plus step 0's « ⏱ ~8 min » header in the transcript text, author's go in design D7); verify `cd dojo && npm test`
- [x] 2.7 Full checks green: `cd dojo && npm test && npm run band:check && npm run solutions:check`

## 3. Docker mode

- [x] 3.1 The intro panels render the same in Docker mode (no `{shell}` in them): a test renders `intro-sdd` with `DOJO_RUNTIME=docker` and compares it to host mode; verify `cd dojo && npm test`

## 4. README, notes, config

- [x] 4.1 `README.md`: plans in both modes per the go of 1.1 and the quota line of design D5; « Bloqué ? » section per design D6, naming no facilitator-only command; verify against the dojo-setup « Root README » scenarios and `grep -n "Teams" README.md`
- [x] 4.2 `dojo/facilitator/notes.md`: one line under « Pendant l'atelier » saying the three intro panels after the setup repeat the deck and ⏭ Passer l'intro skips them; verify by reading the section
- [x] 4.3 `openspec/config.yaml`: the audience line names the plans of 1.1 instead of « Claude Code Teams subscription »; verify `openspec validate add-self-guided-intro --strict`

## 5. Author play and sign-off

- [x] 5.1 Write the panels of step 0 to `dojo/.dojo/panels-step-1.txt` (from `npm run dojo -- screens --content . --step 1`: `--step 0` writes an empty gallery, step 0's shots open the first phase step's) for the author to read, then the author plays step 0 from a reset (`npm run reset -- --yes`): read the three panels once, then a second run with ⏭ Passer l'intro, and a restart on « Tes skills »; feedback applied
- [x] 5.2 Author's go recorded in this change (commit « docs: record the author's go on add-self-guided-intro »)

Author's go (2026-12-01): step 0 played and tested, « all good », no change requested. The quota
line was shortened before the go (« d'Opus » dropped: the prerequisites already say Opus).

## Workflow follow-up

- Archive the change (main specs `dojo-setup` and `dojo-docker` updated).
- Fast-forward main and push after the author's OK.
- Later, once the GitHub repo exists: swap the clone URL in README, deck and notes.
