# Tasks

Commands run from `dojo/` unless stated otherwise.

## 1. Checks before building

- [x] 1.1 Copy the spike mod into `dojo/.claude/skills/dojo-band/` (no logic change), start a fresh `claude` in `dojo/` with the session mods folder turned off, and confirm with the author that the band loads with no question, or which question appears. Record the result and the CLI version as a "Checked" note under D2 in design.md; if it does not load, stop and decide the fallback with the author. Validate: author confirms the band is shown in a fresh session
- [x] 1.2 In that session, confirm that a Button running `$.process.run(["npx", "tsx", "tools/dojo.ts", "state"])` works without a permission prompt, and how long it takes. Add the result to the same note. Validate: author confirms; the note gives the time

## 2. Panel model in the tool

- [x] 2.1 Add `tools/panel.ts` with the `Panel`, `Line` and `Button` types and `buttonOf(option)` (D1): tool actions become `{ tool: argv }`, `gate` and `compare` become `{ conductor }`, `pause` becomes `{ local }`. Unit tests map every `Action` of the union. Validate: `npx vitest run tools/panel.test.ts`
- [x] 2.2 Add a panel builder for each screen of step 0 (welcome, prefix with suggestion button and input field, setup plan, setup result with ✓/✗ checks and « revérifie », big picture, how it works), in French, short versions (D5). `ScreenOutput` gains `panel`. Validate: `npx vitest run tools/panel.test.ts tools/setup-flow.test.ts`
- [x] 2.3 Add the panel builders for phase steps: brief (Déroulement ①–⑤ with the « ❓ Une question ? Tape-la dans le prompt. » line, Brief with goal, contract and prompt, Stats), menu, hint, improve, gate result (checks, judge lines, reward), progress, rescue plan, rescue done, end. Validate: `npx vitest run tools/panel.test.ts tools/screens.test.ts`
- [x] 2.4 Write `.dojo/panel.json` (temp file, then rename) after every command that returns a screen, add the `dojo.ts panel` command, and write `.dojo/prompts/step-N.txt` with the prefix filled in when a brief panel is built. Remove `--file` and `screen.txt`. Validate: `npx vitest run tools/ && npm run dojo -- panel && test -s .dojo/panel.json`
- [x] 2.5 Size test: every panel of steps 0 and 1 (each tab, buttons and status included) has lines of at most 70 columns (inside the frame); heights are reported in the gallery, not limited (the band scrolls). Validate: `npx vitest run tools/panel.test.ts`
- [x] 2.6 Gallery: `screens --content .` also writes `.dojo/panels-step-<last>.txt`, every panel drawn as the band would, all tabs. Validate: `npm run dojo -- screens --content . && test -s .dojo/panels-step-1.txt`

## 3. The band mod

- [x] 3.1 Write the mod in `dojo/.claude/skills/dojo-band/` (D2): manifest, hooks list, types contract, `register.tsx` with session-start load, `AbovePrompt` layout B, tabs with hotkeys 1–3, buttons with hotkeys, input field, note line, status line, empty lines as a space. Validate: `claude plugin validate .claude/skills/dojo-band`
- [x] 3.2 Wire the actions: `{ tool }` through `$.process.run` with busy state and timeouts (5 min for `setup-apply`), `{ conductor }` through `$.command.run` with busy until `turn.complete`, `{ local }` in the mod, a panel re-read on `turn.complete`, and the three one-line fallbacks (not in `dojo/`, no `node_modules`, unreadable panel). Validate: `claude plugin validate .claude/skills/dojo-band`
- [x] 3.3 Add 📋 Copier le prompt with `$.ui.copy`, the toast naming the prompt file, the 📋 Prompt view on failure, and « 📋 Voir le prompt » in the Brief tab (D3). Validate: `claude plugin validate .claude/skills/dojo-band`
- [x] 3.4 Mod tests in `hooks/band.test.tsx` on the terminal surface, from seeded panels: the welcome panel draws, keys 1–3 switch tabs, a second press while busy runs nothing, a failed copy opens the 📋 Prompt view, an unreadable panel shows « Tape /dojo ». Add an npm script `band:check` running validate, type-check and `claude plugin test`. Validate: `npm run band:check`

## 4. Conductor and session

- [x] 4.1 Rewrite `.claude/skills/dojo/SKILL.md` to the three entries of D4 (`/dojo`, `/dojo gate`, `/dojo compare`), with no screen printing and no `AskUserQuestion`. Update `tools/skill.test.ts` to check that the skill names only those entries and never `AskUserQuestion`. Validate: `npx vitest run tools/skill.test.ts`
- [x] 4.2 Make `record-gate` write the panel like every other command, so the band shows the result after `/dojo gate`. Validate: `npx vitest run tools/gate-record.test.ts`
- [x] 4.3 Write `dojo/CLAUDE.md` (D4): the band shows the screens, never print or reword one; the sandbox is the participant's work; the solution policy with its French reply; concept questions inline in at most 10 lines; file questions to `dojo-tutor`. Validate: `grep -q "Sauve-moi" CLAUDE.md && grep -q "dojo-tutor" CLAUDE.md`
- [x] 4.4 Update `.claude/hooks/session-start.mjs`: say the dojo is in the band above the prompt, and if no band is shown, to update Claude Code to the minimum version; keep the `npm ci` warning. Update its test. Validate: `npx vitest run tools/hooks.test.ts`

## 5. Docs

- [x] 5.1 Update the root README: minimum Claude Code version, terminal only (no desktop app), a terminal at least 80 columns wide, start with `cd dojo && npm ci && claude` (no `/dojo` needed). Update `tools/README.md` for the panel and the mod. Validate: `grep -q "terminal" ../README.md`
- [x] 5.2 Update design doc §5.1–5.3 (`docs/superpowers/specs/2026-10-04-sdd-dojo-design.md`): menus are band buttons, questions are typed in the prompt, screens are panels, long texts are presented live; add a dated decision note. Validate: `grep -q "bandeau\|band" ../docs/superpowers/specs/2026-10-04-sdd-dojo-design.md`

## 5b. From the author's first play-through (2026-10-31)

- [x] 5b.1 Guard the sandbox: the sandbox session read `../dojo` (steps, rubric, gates) and ran the gate's checker. `sandbox-template/` gets deny rules on the parent and `../dojo` in `.claude/settings.json`, Bash restricted from reading outside the folder where Claude Code allows it, and a short `CLAUDE.md` (work only in this folder, never read `..`). Gate 00 checks the guard is in place. Validate: `npx vitest run gates/ tools/` and a headless session in a real clone that tries to read `../dojo/rubrics/01.md` is refused
- [x] 5b.2 Stars said up front (option D): « Comment ça marche » says ⭐ and ⭐⭐ reward following the contract and a careful skill, ⭐⭐⭐ a rule of your own. Validate: `npx vitest run tools/panel.test.ts`

- [x] 5b.3 A reset command to start the dojo from the beginning: `npm run reset` lists what it would delete, `npm run reset -- --yes` deletes the journey's sandbox (only a dojo sandbox outside `dojo/`) and `.dojo/`, then writes the welcome panel. README « Recommencer de zéro » uses it. Validate: `npx vitest run tools/panel.test.ts`
- [x] 5b.4 Rubric 01: a pasted brief earns no touch (the practices skill-creator adds by itself do not count); the eval's `contract` level must get ⭐ or ⭐⭐. Validate: `npm run evals -- --step 1`
- [x] 5b.5 No 📋 Progression button: the third tab, renamed 📊 Progression, carries the whole progress (each step with its stars, attempts and hints). Validate: `npx vitest run` and `npm run band:check`

## 6. Hand-off

- [x] 6.1 Run the full suite, the band checks and the reference checker. Validate: `npm test && npm run band:check && npm run solutions:check`
- [x] 6.2 Update `feedback/step-1.md` for the band: how to start, what to try (the same 19 rows, with buttons, the input field, 📋 Copier and its fallback, questions typed in the prompt), and a fresh **Feedback** section. Validate: `grep -q "bandeau" ../feedback/step-1.md`
- [x] 6.3 The author plays steps 0 and 1 on the band from `feedback/step-1.md` and reviews `.dojo/panels-step-1.txt`. Iterate on their feedback until they declare it done. Validate: author sign-off recorded in `feedback/step-1.md`

## Workflow follow-up

- Commit on a branch `add-dojo-band` (no Co-Author line), then archive the change.
- Delete the spike mod from the session's mods folder.
- Update the SDD Dojo status memory; next is `add-step-2-implement`.
- Later: try the band in the Claude desktop app.
