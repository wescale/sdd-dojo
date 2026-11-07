# Bonus (Retro) on the dojo band: test note for the author

Play the bonus as a participant would, on the band. It comes after step 5 and is **not checked**:
no contract, gate, judge, stars, rescue, evals or reference. The participant builds `dp-retro`
with skill-creator, uses their factory on real work in one sandbox session and corrects it when it
goes wrong, then runs `/dp-retro` in that same session: each correction is traced to the `dp-*`
skill that let it through, with one proposed change per correction, and nothing is applied until
they pick. 🏁 Terminer le parcours leads to the end screen. The bonus never changes the belt, never
counts for 🥋 or 🧘, and is not on the score card. Write what you notice under **Feedback** at the
end; I iterate from there.

The boss is gone too: no `ref-auto`, no T3 (template, states, acceptance suite), no
`states/step-6`, and the setup screens say « ★ en bonus, ta retro ».

Every bonus panel, each tab, with its buttons and height, is in `dojo/.dojo/panels-step-6.txt`
(regenerate with `npm run dojo -- screens --content . --step 6` from `dojo/`).

## How to start

No template change: your journey goes on. From `dojo/`, start `claude`, then either:

- **Continue:** play step 5 to a PASS (or keep yours), then ➡️ Étape suivante.
- **Rescue step 5:** 🛟 Sauve-moi, ✅ Oui, then ➡️ Étape suivante.

A journey that already reached « FIN DU PARCOURS » before this change stays on the end screen (a
finished journey is never reopened). The author's was reopened by hand on the bonus brief, as ➡️
would have done (backup in `dojo/.dojo/progress.before-bonus.json`).

To start over instead: `npm run reset -- --yes`, set up (prefix `dp`), rescue steps 1 to 5. A
sandbox created before this change still has `backlog/T3.md`: nothing reads it.

## What to try, and what to expect

| # | Try | Expect |
|---|---|---|
| 1 | ➡️ Étape suivante after step 5 | The bonus brief at once. Frame « BONUS · RETRO · dp-retro », status « 🟤 Retro bonus ». Déroulement opens « Tu construis `dp-retro` : tes corrections deviennent des changements de tes skills. », then ① to ⑤, and ends with 📖 « L'idée : le skill retro de Matt Pocock » and its URL |
| 2 | Look at the buttons and tab 2 | Only 🏁 Terminer le parcours, 🤔 Indice, 📜 Consigne (+ the two 📋 prompt buttons): **no ✅ Vérifier, no 🛟**. Tab 2: « 🎯 ★ bonus, ton usine apprend de tes corrections. » and four `- ` lines, **no « Ce que le gate vérifiera »** |
| 3 | Tab 3 (📊 Progression) | Steps 1–5 as before, then « ▶ ★ Retro — bonus, non noté », no stars |
| 4 | Type `/dojo gate` | One sentence: « le bonus n'est pas vérifié : essaie l'idée, puis 🏁 Terminer le parcours ». **No agent is dispatched**, nothing recorded, the band unchanged |
| 5 | 📋 Copier le prompt | « Utilise skill-creator pour créer un skill "dp-retro" que je lance moi-même en fin de session (disable-model-invocation: true). … rien n'est appliqué avant mon choix. Ne le lance pas … », then the « Mes ajouts » line |
| 6 | Terminal 2: build `dp-retro` with the prompt; `/exit`, `claude` | `.claude/skills/dp-retro/SKILL.md` with `disable-model-invocation: true`; skill-creator does not run it |
| 7 | Same fresh session: real work with corrections, e.g. settle T2's `[OPEN]` items and `/dp-implement T2`; correct it when it goes wrong (say it is wrong, rephrase, refuse a tool call, fix a file by hand) | Your factory at work; nothing on the band changes |
| 8 | Same session: `/dp-retro` | A numbered table: one row per correction, the `dp-*` skill or agent that ran, what should have stopped it, one proposed change. Nothing applied. A session with no correction should say so, not invent one |
| 9 | Pick numbers; then a fresh session and the corrected skill again | The picked changes applied to your `dp-*` skills; does the error come back? |
| 10 | 🤔 Indice ×3 | 1: what counts as a correction (and an empty retro is fine); 2: read the `SKILL.md` that ran, « rien ne couvrait » vs « n'a pas tenu »; 3: a small, checkable change, a test or script beats one more sentence. None gives a rule for a `dp-*` skill |
| 11 | 🏁 Terminer le parcours | « FIN DU PARCOURS — bravo, dp ! »: the score card lists steps 0–5 only (no Retro row), belt still 🟤 MARRON, your achievements (🥋 and 🧘 were decided at step 5; hints read on the bonus cost nothing) |
| 12 | `/clear`, then `/dojo` | The band redraws on the end screen |
| 13 | Setup panels (after `npm run reset -- --yes`, or in `dojo/.dojo/panels-step-0.txt` via `npm run dojo -- screens --content . --step 0`) | Vue d'ensemble ends « et ★ en bonus, ta retro. »; L'app et les tickets lists T1 and T2 only; the setup plan's tree shows `backlog/T1.md T2.md` |

## Known limits (by design, for this change)

- Nothing checks the bonus: a broken retro skill goes unnoticed by the dojo. The format check
  parses the step file, and this play-through is the review.
- The retro reads the current session only: the sandbox guard blocks `~/.claude/projects/`, so a
  past session by id would need the participant to allow that path themselves.
- Change from design D2: `/dojo gate` is refused by `npx tsx tools/dojo.ts context --gate`, which
  the conductor now runs **before** dispatching `dojo-gate` (it used to dispatch first). Plain
  `context` still works on the bonus, so `dojo-tutor` can answer questions about your retro.
- The band texts are D1 word for word; three Déroulement lines are wider than 70 columns and wrap
  (the band wraps prose, as at step 5). The Pocock URL is 71 columns: on an 80-column terminal it
  is cut by one character onto a second line, like step 5's article URL.
- No state rebuild: `backlog/T3.md` left the template and states 1–5 together, and
  `npm run solutions:check` stays green.

## Feedback

**Sign-off (2026-11-07):** the author looked at the bonus brief on the band (Déroulement and
Brief tabs) and accepted it as is (« ok, ça me va ! »), without playing the retro itself:
add-bonus-retro task 5.3 is checked. The full run through the bonus stays for the §11 dry-run.
