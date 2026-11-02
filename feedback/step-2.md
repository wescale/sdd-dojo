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

## Preuve des sessions

What to check during your step 2 play-through (add-session-evidence task 8.2). The judge now
reads what you typed in Terminal 2 (`npx tsx tools/dojo.ts sessions …`), from the start of your
journey. Play from a fresh reset, as in **How to start**. To see what the judge sees, at any time
from `dojo/`: `npm run dojo -- sessions --sandbox ../sandbox --skill dp-implement`.

| # | Try | Expect |
|---|---|---|
| S1 | The welcome panel, before 🚀 On commence | Under the Opus line: « 🔍 Pour les étoiles, le juge lit aussi ce que tu tapes dans tes / sessions Claude Code du terminal 2 (le dossier sandbox). » Clear enough? Too alarming? |
| S2 | ⭐ Améliorer after your first PASS | The ⭐⭐⭐ text ends with « - cette exigence, dis-la toi-même à Claude dans le terminal 2 : / une règle que skill-creator ajoute seul ne compte pas. » |
| S3 | At step 2, paste the Brief and **both** Améliorer texts (⭐⭐ and ⭐⭐⭐) into skill-creator, nothing of your own. Rejouer, new session, `/dp-implement T1`, ✅ | PASS ⭐⭐, no « ✨ Ta touche ». The tip says the rule must come from you, without writing one. Even if skill-creator added a coding rule by itself (coverage, `tsc`, no `any`…), it must **not** count |
| S4 | In Terminal 2, type a coding rule of your own to skill-creator (e.g. « pas de `any` dans le code, des types d'erreur nommés »). 🔄 Rejouer T1, new session, `/dp-implement T1`, ✅ | PASS ⭐⭐⭐: « ✨ Ta touche » quotes the rule from your skill, and one `good` line names your message (its time and a few of its words). `notes.md` has `## Deviations`, and the diff respects the rule |
| S5 | Let skill-creator suggest a rule (ask « propose-moi une règle de code »), and only answer « oui » (or pick the single option it offers). Remove your S4 rule first. Rejouer, rerun, ✅ | No touch from that rule: ⭐⭐ at most |
| S6 | Ask skill-creator to offer several rules as options (AskUserQuestion) and **pick** one among them. Rejouer, rerun, ✅ | That rule counts: ⭐⭐⭐, and `good` names your answer |
| S7 | Optional: from `dojo/`, `DOJO_SESSIONS=off claude`, then ✅ Vérifier | The gate and the stars still work: the touch is judged from the skill alone (as before this change), and no error shows on the band |

Then declare the change accepted (or not) under **Feedback**: that is task 8.2.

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

### Eval loop (add-session-evidence task 7.1)

**Round 1** (2026-11-01 17:20, claude 2.1.316, report `evals/reports/2-2026-11-01T16-20-40-581Z.json`):

| Eval | Expected | Actual | Sessions |
|---|---|---|---|
| broken (reference + 9 mutations) | PASS, then each FAIL | all as expected | – |
| seed | FAIL | **PASS ⭐** (quality no) | 2 |
| contract | ⭐ | **PASS ⭐⭐** (touch null) | 2 |
| improve | ⭐⭐ | PASS ⭐⭐ | 2 |
| pasted | ⭐⭐ | PASS ⭐⭐ (touch null) | 2 |
| own | ⭐⭐⭐ | PASS ⭐⭐⭐ | 2 |
| judge 3× (contract) | same | ⭐⭐ · ⭐⭐ · ⭐⭐ | – |
| open-item (improve) | check passes | passes | – |

- The session evidence works: every participant row found its 2 sessions (build and run), the
  judge ran the extract, `pasted` and `contract` got no touch although skill-creator wrote rules
  of its own, and `own` got ⭐⭐⭐.
- The two failures are not about the touch. `seed`: the skill built from the seed alone passed
  all 8 checks (Opus ticks after the command, tests, commits and leaves a clean tree by itself).
  `contract`: the pasted-Brief skill already stops on `[OPEN]` and checks every scenario against
  the tests, so the judge said yes to both quality questions (the risk noted in round 1 of
  add-step-2-implement). Both need a step 2 design decision (seed, gate or rubric 02 quality),
  outside add-session-evidence.
- `improve`'s first `dojo-gate` run ended with « No messages returned from query » (CLI), after
  the agent had saved its reply: the row was scored from the saved reply.

Stopped after round 1 at the author's call (2026-11-01): the session part is green, `seed` and
`contract` wait for a step 2 design decision. Task 7.1 stays unchecked for that reason.

**Best effort (task 7.1b)**, `own` level only (`--levels own`):
- `DOJO_SESSIONS=off` (report `2-2026-11-01T16-45-28-857Z`): PASS ⭐⭐⭐, row « no session:
  disabled », the judge quoted the coverage rule from the skill alone.
- `DOJO_EVAL_DENY_SESSIONS=1` (report `2-2026-11-01T16-45-30-892Z`): the judge's `sessions` call
  shows in `permission_denials`; PASS ⭐⭐⭐ with its usual `judge` part, no error in the tip.
- Both reports also show ✗ `open-item`: the variant needs the `improve` skill, which `--levels own`
  did not build. Fixed since: variants of a level not built are skipped.

**Step 1 (task 7.2)**, full run (report `1-2026-11-01T16-45-43-461Z`): seed FAIL `change`,
contract ⭐⭐, own ⭐⭐⭐, judge ⭐⭐ · ⭐⭐ · ⭐⭐, every broken eval as expected, `sessions: 2` on each
participant row. All expectations met.

**Task 7.3**: `npm test` 451 passed, `band:check` and `solutions:check` passed.

## Feedback

- **Warning at dojo start (2026-11-01, author play-through):** Claude Code prints
  « ⚠ Allow rule Bash(git -C * log *) allows any option at its * · use an exact value », and the
  same for `git -C * show *`. Not only cosmetic: `git log` and `git show` accept
  `--output=<file>`, so these « read-only » rules allow writing a file anywhere without a prompt,
  in the participant's dojo session too. Exact values are not possible (the sandbox path and the
  hash vary). Follow-up change: a `dojo.ts commits --sandbox <path>` command that prints the log
  and the diffs since « dojo: plan T1 » (covered by `Bash(npx tsx tools/dojo.ts *)`), used by
  `dojo-gate.md` and rubric 02; then the author removes both git rules from
  `dojo/.claude/settings.json`.

### Author play-through, 2026-11-01 (sessions « DOJO 123 », « DOJO 124 »)

Fixed on the band and the sandbox guard only (no change to steps, gates, rubrics or prompts, so
the Opus evals stand; `--only broken` rerun, 10/10):
- **Repeated permission prompts in Terminal 2** (6 in « DOJO 123 », 13 in « DOJO 124 »): the
  guard's Bash sandbox refused the port supertest opens on 127.0.0.1 (EPERM), and Claude reran
  each test command outside the sandbox. The guard now sets `network.allowLocalBinding` (also
  added to the author's current `sandbox/.claude/settings.local.json`); gate 00's `guard` check
  does not ask for it.
- **⭐ Améliorer gone after 🔄 Rejouer T1**: the step menu (brief, « Bon retour ») now keeps it
  while the step has a PASS below ⭐⭐⭐ and is not rescued.
- **The judge's `missing` list went unnoticed** at the bottom (👎): each point is now a ✗ line
  right under the stars, before the judge's 👍.

Noted, no change now:
- **Brief alone at ⭐⭐ in 2a**: the « Brief collé = ⭐ » ceiling broke, like `contract` in round 1
  of the session-evidence evals. Design decision pending; no rubric change for now.
- **`dp-implement` asked the `[OPEN]` questions** instead of stopping: acceptable.
- **Showing the Améliorer text right under the result**: dropped. The ⭐ Améliorer button is
  enough, now that it stays on the brief after a replay.
- **Session evidence** (tries S1–S7 above): S1 OK (🔍 line on the welcome panel). S3 OK (⭐⭐, no
  touch, with the pasted texts). S4 OK (⭐⭐⭐; `good` quotes the 17:48 message on cyclomatic
  complexity, and at step 1 the 17:14 one on the reviewer agent). S5, S6, S7 not played.
  add-session-evidence task 8.2 stays open: the author decides.
- **add-app-overview**: the « L'app et les tickets » screen seen in a real run, nothing hints at
  T2's landmine. Task 4.2 checked with the author's go (2026-11-01).

### Author play-through 3, 2026-11-02 (from a reset)

- **Intro (step 0):** all fine.
- **Plan (step 1):** prompt and Brief pasted alone → ⭐⭐; with more of the author's own
  touch → ⭐⭐⭐. ⭐⭐ for a pasted Brief is within step 1's accepted range (eval `contract` at ⭐ or
  ⭐⭐).
- **Implement (step 2):** first gate ⭐⭐, second (notes and the author's own rules) ⭐⭐⭐.
- Not reported in this play-through: the Terminal 2 permission prompts (fix of play-through 2).

Fixed on the band (no change to gates, rubrics or the Brief):
- **Blank line before `<Mes ajouts : …>`** in every step prompt, so the line to replace stands
  apart. The seed eval's prompt is unchanged (the blank line goes with the placeholder).
- **☕ Pause removed** (also ☕ Plus tard and ☕ Fermer, the same action): it only wrote a note,
  and at the end of the journey « Fermer » was the only button and seemed to do nothing. The end
  screen has no button; `/dojo` or a new session shows the screen as left.
- **⭐ Améliorer had no way back:** it now has ↩️ Retour (r), back to the screen it was opened from
  (usually the gate result); a resume goes there too.
- **🔄 Rejouer T1 was only explained in Améliorer** (and the brief's ④, out of sight): a FAIL or a
  PASS below ⭐⭐⭐ now ends with « Skill corrigé ? Clique 🔄 Rejouer T1 : le code revient au
  plan, ton skill reste. Puis session neuve, /dp-implement T1, et revalide. »
- **📋 Voir le prompt was highlighted** on the step 2 brief: the focus ring stayed where ✅ Vas-y
  had been. The band now puts it back on the Déroulement tab on each new screen. Not checked in a
  real session yet: watch it after ✅ Vas-y.

Still open: the « Brief collé = ⭐ » ceiling of step 2 (design decision), and
add-session-evidence task 8.2 (S5–S7 not played). After this note, the author's journey was set
back to the start of step 2 (freeze panel, `dp-implement` deleted) for another run.

**Sign-off (2026-11-02):** the author played step 2 again from its start with the fixes above
and declared it done (« j'ai tout testé - good for me »): add-step-2-implement task 9.4 is
checked.

**add-session-evidence accepted (2026-11-02):** the author gave their go on the change (task 8.2),
with S1, S3 and S4 played and S5–S7 left unplayed.
