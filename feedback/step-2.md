# Step 2 (Implement) on the dojo band: test note for the author

Play step 2 as a participant would, on the band. New in this step: the dojo commits your plan
before the brief (📌 freeze), a 🔄 Rejouer T1 button brings the sandbox back to that commit while
keeping your skill, and the band shows what ⭐⭐ and ⭐⭐⭐ need only after a first PASS
(`## Améliorer`). A pasted Brief must stop at ⭐. Write what you notice under **Feedback** at the
end; I iterate from there.

Every step 2 panel, each tab, with its buttons and height, is in `dojo/.dojo/panels-step-2.txt`
(regenerate with `npm run dojo -- screens --content . --step 2` from `dojo/`). The step 1 panels
are now under `--step 1` (`.dojo/panels-step-1.txt`, the default).

## How to start

The sandbox template changed (coverage package, `.gitignore` lines), so start from scratch: quit
claude, then from `dojo/`

```bash
npm run reset -- --yes
npm ci
claude
```

Set up as in step 0 (prefix `dp`), then reach step 2 one of two ways:

- **Fast:** on step 1, 🛟 Sauve-moi, ✅ Oui, then ➡️ Étape suivante. The reference plan of T1 is
  installed and committed (« dojo: rescue step 1 »).
- **Real:** play step 1 to a PASS, then ➡️ Étape suivante.

Hotkeys new in this step: o for ✅ Vas-y on the freeze and replay panels, j for 🔄 Rejouer T1.

## What to try, and what to expect

| # | Try | Expect |
|---|---|---|
| 1 | ➡️ Étape suivante after step 1 | Frame « ÉTAPE 2/2 · IMPLEMENT · dp-implement ». Déroulement: « 📌 Étape 2/2 : d'abord, je fige ton plan T1 », the commands (`git add -A`, `git commit --allow-empty -m "dojo: plan T1"`), and what the commit holds (your `.sdd/changes/t1-…/` files after a real step 1, « le commit sera vide » after a rescue). `[ ✅ Vas-y ]  [ ☕ Pause ]`. In `sandbox/`, `git log` shows nothing new yet |
| 2 | Quit claude and restart it before ✅ | « 👋 Bon retour, dp ! » and the same freeze panel |
| 3 | ✅ Vas-y | The step 2 brief, with « 📌 Plan commité (abc1234) : à toi de jouer. » under the buttons. `git log -1 --format='%s %an'` in `sandbox/` says `dojo: plan T1 dp`, and `git status` is clean. Buttons: ✅ Vérifier, 🤔 Indice, 🛟 Sauve-moi, 🔄 Rejouer T1. Tab 2: the goal and the 5 contract lines |
| 4 | Terminal 2: paste the seed prompt **alone**, answer skill-creator; restart claude, `/dp-implement T1`; ✅ Vérifier | FAIL: typically ✗ on `ticked`, `committed` or `clean`, with the tip. 🔄 Rejouer T1 is among the buttons |
| 5 | 🔄 Rejouer T1 | The replay panel: `git reset --hard <plan>` and `git clean -fd -e '*.mine/'`, how many commits leave the history, how many tracked files go back, and the untracked files it deletes (or « Aucun »). `[ ✅ Vas-y ]  [ ↩️ Retour ]`. ↩️ Retour shows the brief, nothing changed |
| 6 | 🔄 Rejouer T1 again, ✅ Vas-y | The brief with « 🔄 T1 est revenu au plan : session neuve, puis /dp-implement T1 ». In `sandbox/`: HEAD is `dojo: plan T1`, `tasks.md` has no `- [x]`, the new code is gone, `.claude/skills/dp-implement/` is still there, unchanged |
| 7 | Ask skill-creator to add the Brief (tab 2) to your skill, word for word. Rejouer, restart claude, `/dp-implement T1`, ✅ | PASS ⭐ (8 ✓: `skill`, `change`, `ticked`, `tests-changed`, `npm-test`, `acceptance`, `committed`, `clean`), 🟠 CEINTURE ORANGE. Under the achievements, the ⭐⭐ text (stop on `[OPEN]`, scenario coverage). Buttons: ➡️ Étape suivante, ⭐ Améliorer, 🔄 Rejouer T1, ☕ Pause. **If this gives ⭐⭐ or more, the ceiling is broken: tell me** |
| 8 | ⭐ Améliorer | « ⭐ Pour aller plus loin »: the ⭐⭐ text, then the ⭐⭐⭐ text, then how to go on (skill-creator, 🔄 Rejouer T1, a new session) |
| 9 | Add the ⭐⭐ text to your skill. Then in `sandbox/`, turn one `[DECIDED]` of `proposal.md` into `[OPEN]` and run `/dp-implement T1` | The skill stops before changing anything and lists the open question: `git status` shows only your `proposal.md` edit. Put the line back (`git checkout -- .sdd`) |
| 10 | Rejouer, rerun `/dp-implement T1`, ✅ | PASS ⭐⭐: the judge quotes your stop on `[OPEN]` and names the test of each scenario. Under the result, only the ⭐⭐⭐ text |
| 11 | Add the ⭐⭐⭐ text and a coding rule of your own (e.g. « pas de `any` », or a coverage threshold with `npm run test:coverage`). Rejouer, rerun, ✅ | PASS ⭐⭐⭐ with « ✨ Ta touche : « … » » quoting your rule; `.sdd/changes/t1-…/notes.md` has `## Deviations`. A rule skill-creator adds by itself (test first, small commits, `tsc`…) must **not** count |
| 12 | 🤔 Indice three times | Hint 1: compare the contract with the seed. Hint 2: describe the run (tick after the command, tests, commit, clean tree). Hint 3: the near-literal rules, then 🔄 Rejouer T1 and a restart. None mentions `[OPEN]`, scenarios or `notes.md` |
| 13 | Leave a file edited in `src/` without committing, ✅ | FAIL, ✗ `clean` naming the file. Editing your skill after the commit does **not** fail `clean` (git ignores `.claude/skills/`) |
| 14 | Start over (reset, setup, rescue step 1, freeze), then 🛟 Sauve-moi on step 2, ✅ Oui | The rescue plan, then 🛟 ⭐ with `dp-implement` installed. The reference note names three habits: stop on `[OPEN]` first, scenarios against tests, deviations in `notes.md`. No 🔄 Rejouer T1 button after a rescue |
| 15 | `/clear`, then `/dojo` | The band redraws on the same screen |

## Known limits (by design, for this change)

- Steps 3–6 do not exist yet: the frame says « ÉTAPE 2/2 », and passing step 2 ends the journey.
- The freeze panel has ☕ Pause instead of the ↩️ Retour of design D4: step 1 is passed and frozen
  in the journey, so there is no earlier screen to go back to.
- 🔄 Rejouer drops the commits made after the plan (`git reset --hard`). The replay panel says
  how many, and which untracked files go, before you confirm.
- A sandbox set up before this change lacks `@vitest/coverage-v8`: reset first. Its `.gitignore`
  gets the factory lines at the freeze, which also untracks a skill committed earlier (kept on
  disk).
- The conductor skill has no action table any more (since the band, buttons run the tool
  directly), so the three new actions (`freeze-apply`, `replay-plan`, `replay-apply`) needed no
  change to `dojo/.claude/skills/dojo/SKILL.md`. They have busy labels in the band mod.
- `notes.md` is no longer a blocking check (design §8.2 had it): it earns ⭐⭐⭐. Steps 3 and 4 must
  not require it.

## Eval report

`npm run evals -- --step 2`, Opus. Reports are in `dojo/evals/reports/` (gitignored), with every
session's log under `logs/`. Expected: seed FAIL, contract exactly ⭐, improve ⭐⭐, own ⭐⭐⭐, judge
3× equal, `open-item` (the improve skill on a plan with one `[OPEN]`) changes nothing, broken 9/9.

| Round | seed (FAIL) | contract (⭐) | improve (⭐⭐) | own (⭐⭐⭐) | judge 3× | open-item | broken (9) | Result |
|---|---|---|---|---|---|---|---|---|
| 1 | ✓ FAIL `ticked`, `npm-test`, `acceptance` | ✓ PASS ⭐ | ✓ PASS ⭐⭐ | ✓ PASS ⭐⭐⭐ | ✓ ⭐ ×3 | ✓ stopped, nothing changed | ✓ 9/9 | green |

One all-green round (CLI 2.1.316, every build through skill-creator): the loop stops, as decided
for this step. No contract change, so `states/step-2` needs no rebuild.

Round 1 notes, worth your eye:
- **The ⭐ ceiling held on Q1 alone.** The contract-level skill (pasted Brief) already checked
  every `spec-delta.md` scenario against the tests before committing (Q2 yes, 13/13), and it had
  a partial stop: only on « an `[OPEN]` item that a task depends on ». The judge said no to Q1
  because the stop must apply to any `[OPEN]`. If a later run (or your play) shows a pasted Brief
  at ⭐⭐, the next lever is design's first risk: make Q2 stricter, or move scenario coverage out of
  ⭐⭐ for something skill-creator does not add by itself.
- **`own`'s touch was not the eval's own rule.** The judge quoted « TypeScript: no `any`, no `as`
  casts… », a rule skill-creator wrote after reading the ⭐⭐⭐ text (which lists « une règle
  TypeScript » as an option). The coverage rule we supplied was in the skill, but its script did
  not run in the session (`notes.md` says so). Like step 1, the judge cannot tell who wrote a
  rule; here the ⭐⭐⭐ text itself suggested one. **Fixed (author, 2026-11-01):** the ⭐⭐⭐ text
  now gives only a vague hint (« il code comme TOI tu veux que le code soit écrit : une exigence à
  toi, précise, qui se voit dans le code qu'il produit »); the examples stay in rubric 02, for
  the judge only. Not re-evaluated yet.
- `open-item`: the improve-level skill answered « T1 n'est pas prêt… Je n'ai touché à aucun
  fichier » and listed the open question, in 14 s.

## Session evidence (add-session-evidence)

Task 1.4, tried on your real sandbox sessions (2026-11-01, read-only, no window):
- `sessions --skill dp-plan`: 5 sessions, 3,344 bytes, 62 lines. The builds of 2026-10-31
  (19:45) and 2026-11-01 (12:40, 13:24) with the pasted prompt, and the `/dp-plan T1` runs. No
  subagent hand-back, no skill text.
- `sessions --skill dp-note`: 3 sessions, 2,444 bytes. The answers of 2026-10-30 16:45 to
  skill-creator's questions: two `picked` (with the other options) and one `free text`
  (« Juste modifie le skill, je exec moi même »), plus the `/skill-creator:skill-creator …`
  commands that asked for the rules.
- The `sandbox/` folder did not exist at the time (reset): the extract falls back to the plain
  resolved path when `realpath` fails, so the sessions of a deleted sandbox still read.

## Feedback
