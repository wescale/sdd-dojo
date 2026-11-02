# Tasks

Commands run from `dojo/` unless stated otherwise. Apply after add-step-2-implement's task 9.3
and before its task 9.4 (the author's play-through).

## 1. Session extract

- [x] 1.1 Write JSONL fixtures under `tools/fixtures/sessions/` from the observed format (design Context), anonymised and small: a build session with a pasted seed, a typed rule, an `AskUserQuestion` answer picked and one in free text; injected skill text (`isMeta`), a subagent hand-back, `<local-command-stdout>`, `/exit`; a `/dp-plan T1` session that does not mention `dp-implement`; a session before the window; a subagent file under `<id>/subagents/`; a file with unknown fields only; a non-JSON line. Validate: `ls tools/fixtures/sessions`
- [x] 1.2 Write `tools/sessions.ts` (`extractSessions`, D1–D4) and `tools/sessions.test.ts`: folder name from the real path (a symlinked temp folder), selection by skill name, window, every kept and dropped kind of D3, picked (with the other options) vs free text, bounds and the « older messages left out » count, each « no session » reason, a bad line skipped, a file that throws (skipped and counted, the other session kept), an error listing the folder (`no session: error …`), a file over the size limit, `DOJO_SESSIONS=off`, and that `extractSessions` never throws. Validate: `npx vitest run tools/sessions.test.ts`
- [x] 1.3 Add `dojo.ts sessions --sandbox --skill [--since]` (D5), with a test that it runs without `progress.json` and exits 0 on « no session » and on an internal error. Validate: `npx vitest run tools`
- [x] 1.4 Try it on the author's real sessions: the extract for `dp-plan` lists the build sessions of 2026-10-31 and 2026-11-01 with the pasted prompt, and no subagent hand-back or skill text; the extract for `dp-note` shows the answers to skill-creator's questions of 2026-10-30. Record the output size in `feedback/step-2.md`. Validate: `npm run dojo -- sessions --sandbox ../sandbox --skill dp-plan | head -40`

## 2. Judge input and judge

- [x] 2.1 `dojo.ts context` adds `skill` and `since` (D6, `since` = `startedAt`), with a test for steps 0, 1 and 2. Validate: `npx vitest run tools`
- [x] 2.2 Update `.claude/agents/dojo-gate.md` § 2 (D6): the fifth read, the touch rule (own words or an option picked among others count, a bare « oui » or a lone option does not, dojo text not counted), `good` naming the message, the tip when the rule was never asked, and the fallback (no session, or command denied, failing or unusable: judge as before, no error in the tip). Validate: `npx vitest run tools/skill.test.ts`

## 3. Rubrics

- [x] 3.1 Add the session paragraph to `## Touche perso` of `rubrics/01.md` and `rubrics/02.md` (D7), in French. Validate: `npx vitest run tools/content.test.ts`

## 4. Participant texts

- [x] 4.1 Add the welcome line to `steps/00-setup.md`, `## Bandeau` → `### Bienvenue` and `## Bienvenue` only (D9; add-app-overview edits other sections). Update the panel snapshots and check them by eye. Validate: `npx vitest run tools/content.test.ts tools/panel.test.ts tools/screens.test.ts -u && npm run band:check`
- [x] 4.2 Add the ⭐⭐⭐ line to `steps/02-implement.md` `## Améliorer` (D9). Validate: `npx vitest run tools/content.test.ts && npm run dojo -- screens --content . --step 2`

## 5. Permissions (author)

- [x] 5.1 Ask the author to add `"Read(~/.claude/projects/**)"`, `"Bash(git -C * log *)"` and `"Bash(git -C * show *)"` to `permissions.allow` in `dojo/.claude/settings.json` (D8; auto mode refuses Claude's edits there), then to restart the dojo session. Validate: `jq -e '.permissions.allow | index("Bash(git -C * show *)")' .claude/settings.json`

## 6. Evals

- [x] 6.1 Add the `pasted` level (`DEFAULT_EXPECT.pasted = [2]`, `levelsOf`, `buildPrompt`), pass `skill` and `since` in `gateOnce`, and show the extract's session count in each participant row (D10). Unit tests for `buildPrompt("pasted")` on step 2 and for `levelsOf` on steps 1 and 2; update `evals/README.md`. Validate: `npx vitest run evals && npm run evals -- --step 2 --only broken`

## 7. Eval loop (design §14)

- [ ] 7.1 Run the full step 2 evals on Opus: seed → FAIL, contract → ⭐, improve → ⭐⭐, pasted → ⭐⭐, own → ⭐⭐⭐, judge 3× equal, `open-item` unchanged, broken all FAIL, and every participant row with sessions found. Fix the dojo-gate text, the rubrics or the extractor between rounds; stop at the first all-green round or report after round 3. Record each round in `feedback/step-2.md`. Validate: `npm run evals -- --step 2`
  - Left open at archive (2026-11-02, author's call): round 1 green on the session part; `seed` (PASS) and `contract` (⭐⭐) wait for the step 2 design decision on the « Brief collé = ⭐ » ceiling, to be handled in a change of its own.
- [x] 7.1b Best-effort check: run the step 2 `own` participant with `DOJO_SESSIONS=off` and once with the sessions command denied; both still PASS and return a `judge` part with stars (the touch judged from the skill alone, as before). Validate: `DOJO_SESSIONS=off npm run evals -- --step 2 --only participants`
- [x] 7.2 Re-run step 1's participants and judge repeats: contract stays at ⭐ or ⭐⭐, own reaches ⭐⭐⭐, sessions found. Validate: `npm run evals -- --step 1 --only participants && npm run evals -- --step 1 --only judge`
- [x] 7.3 Run the full suite, the band check and the reference checker. Validate: `npm test && npm run band:check && npm run solutions:check`

## 8. Hand-off to the author

- [x] 8.1 Add a « Preuve des sessions » section to `feedback/step-2.md`: the welcome line to read; at step 2, paste the Brief and both Améliorer texts → ⭐⭐ with a tip saying the rule must come from you; then type your own coding rule in Terminal 2 (skill-creator), 🔄 Rejouer T1, rerun → ⭐⭐⭐ with `good` naming your message; answer « oui » to a rule skill-creator suggests → no touch from it; pick a rule among skill-creator's options → it counts. Validate: `grep -q 'Preuve des sessions' ../feedback/step-2.md`
- [x] 8.2 The author plays these tries within the step 2 play-through (add-step-2-implement task 9.4) and declares this change accepted. Validate: author sign-off recorded in `feedback/step-2.md`
  - Author's go (2026-11-02): change accepted; S1, S3 and S4 played, S5–S7 not played. Recorded in `feedback/step-2.md`.

## Workflow follow-up

- Commit on branch `add-step-2-implement` (or a branch from it), archive add-step-2-implement first, then this change.
