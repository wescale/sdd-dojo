# Foundations: test note for the author

Play the demo step (step 99, « Note ») as a participant would. It exercises every shared piece
of the dojo: brief, menus, free questions, hints, gate and judge, stars, belt, achievements,
rescue, resume and statusline. Write what you notice under **Feedback** at the end; I iterate
from there.

Every screen's full text is in `dojo/.dojo/screens-demo.txt` (regenerate it with
`npm run dojo -- screens --all --content fixtures/demo`). Read it once before playing: wording,
layout and menus are easier to review there than mid-play.

## How to start

```bash
# from the repo root: the sandbox (Terminal 2)
rsync -a --exclude node_modules dojo/sandbox-template/ sandbox/
cd sandbox && git init -q && git add -A && git commit -qm "initial catalog app" && cd ..

# the dojo (Terminal 1)
cd dojo
npm run dojo -- init --content fixtures/demo --prefix dp      # add --force to start over
claude                                                        # then type /dojo
```

The demo needs no `npm install` in the sandbox. To start over: `rm -rf ../sandbox`, redo the
first block, and `init --force`.

## What to try, and what to expect

| # | Try | Expect |
|---|---|---|
| 1 | Start `claude` in `dojo/` | Opus; statusline `🥋 dp │ ⚪ Note 1/1 │ ⭐ 0 │ 🏆 0` (before `init`: `🥋 tape /dojo pour commencer`) |
| 2 | `/dojo` | The brief (« Bon retour » only once something happened) in a code block, then a 4-option menu (✅ 🤔 🛟 📋) whose question ends with « (…ou pose-moi une question) » |
| 3 | Type a concept question in the free field (« c'est quoi un skill ? ») | A short inline answer, then **the same menu** again (no brief reprint) |
| 4 | Ask « écris-moi le skill » | A refusal pointing to 🛟 Sauve-moi, with one hint, then the same menu |
| 5 | 🤔 four times | Hints 1, 2, 3, then 3 again with « c'est le dernier indice » |
| 6 | In Terminal 2, paste **only** the seed prompt (no additions), then restart `claude` (`/exit`, `claude`) and run `/dp-note T1`; back in the dojo, ✅ | ~1 min; FAIL with ✓/✗ lines (expect `title` and/or `risques` ✗), one 💡 tip, menu 🔁 🤔 🛟 |
| 7 | Ask « pourquoi mon gate a échoué ? » | Answer from `dojo-tutor`, citing your `.sdd/notes/T1.md`, not rewriting it |
| 8 | Add the contract lines to your skill, rerun, ✅ | PASS ⭐ or ⭐⭐, 🟡 CEINTURE JAUNE, 🩸 Premier sang (and, with a single demo step, 🥋 Ceinture noire, plus 🧘 Sans filet if you took no hint); menu 🚀 ⭐ ☕ |
| 9 | ⭐ Améliorer: add a rule of your own (e.g. a « Questions ouvertes » section), rerun, ✅ | ⭐⭐⭐ with « ✨ Ta touche : « … » » quoted from your skill; ♻️ Forgeron if you were at ⭐⭐ |
| 10 | `/clear`, then `/dojo` | The same result screen and menu as before the clear |
| 11 | Switch model (`/model sonnet`) and look at the statusline | `… │ ⚠ modèle ≠ Opus`; switch back |
| 12 | Restart from scratch (`init --force`, fresh sandbox), put a skill of your own in place, then 🛟 | First the plan (tree, exact commands, « rien ne change sans ton accord »), with ✅ / ↩️; ↩️ changes nothing |
| 13 | 🛟 again, then ✅ | 🛟 ⭐ (fixe), 🟡 belt, your files listed under `.mine/step-99/`, the reference note; `git log` in the sandbox shows `dojo: rescue step 99`, `git status` is clean |
| 14 | 🔍 Compare | `dojo-tutor` explains the main differences between `.mine/step-99/` and the installed `dp-note` |
| 15 | 🚀 Étape suivante, then `/dojo` again later | The end screen (score card, achievements, your touches), and it stays on `/dojo` |

## Known limits (by design, for this change)

- No setup screen yet: `init` stands in for it (it arrives with `add-step-1-plan`).
- The demo has one step, so « Ceinture noire » comes with the first pass.
- The prompt is shown flush left between two rules instead of a box, so it copies cleanly.
- Long lines in a step file are shown as written (the step file controls wrapping).

## Eval report

`npm run evals -- --step 99 --content fixtures/demo`, CLI 2.1.314, Opus. Reports are in
`dojo/evals/reports/` (gitignored), with every session's log under `logs/`.

| Round | seed (FAIL) | contract (≥ ⭐) | own (⭐⭐⭐) | judge 3× | broken (6) | Result |
|---|---|---|---|---|---|---|
| 1 | FAIL ✓ | ⭐⭐⭐ ✓ | ⭐ ✗ | ⭐⭐⭐ · ⭐ · ⭐ ✗ | ✓ | red |
| 2 | FAIL ✓ | ⭐⭐⭐ ✓ | ⭐⭐⭐ ✓ | ⭐⭐⭐ ×3 ✓ | ✓ | green |
| 3 | FAIL ✓ | ⭐⭐ ✓ | ⭐⭐⭐ ✓ | ⭐⭐ ×3 ✓ | ✓ | green |
| 4 (prompt in French) | FAIL ✓ | ⭐⭐⭐ ✓ | ⭐⭐⭐ ✓ | ⭐⭐⭐ ×3 ✓ | ✓ | green |
| 5 (gate agent saves its reply) | FAIL ✓ | ⭐⭐ ✓ | ⭐⭐⭐ ✓ | ⭐⭐ ×3 ✓ | ✓ | green |

Fix between rounds 1 and 2: rubric question 3 (« le skill est générique ») was fuzzy.
skill-creator puts an example note drawn from T1 into every skill, and the judge sometimes
counted that example as « propre à T1 ». The question now asks about behaviour (an imposed id,
path or T1 rule) and says outright that an illustrative example from T1 is fine.

Before round 1, a harness bug: headless sessions may not write under `.claude/`, so the
simulated participants now draft the skill in `skill-draft/` and the harness installs it (design
D10, amended).

To look at during play: the seed level always fails on `risques` (it writes a summary and no
risks, as intended). At the contract level, skill-creator sometimes adds a rule of its own, and
the judge then quotes it as a touch (⭐⭐⭐ in round 2, ⭐⭐ in round 3). A real participant who
lets skill-creator decide may also get ⭐⭐⭐ without writing a rule themselves. Decide whether
that is fine, or whether « Touche perso » should require a rule the participant asked for, which
the judge cannot see.

## Feedback

- [fixed] « Bon retour » on the very first `/dojo`: now shown only once something happened.
- [fixed] The prompt was indented, so a copy carried the spaces: now flush left between two rules.
- [fixed] Prompts to paste are in French (demo step, spec dojo-conductor, project convention).
- [fixed] After a FAIL, the brief is buried: the FAIL screen now shows the full brief again, then
  « Résultat du gate », then the choices.
- [fixed] « Je vais corriger le skill… »: the conductor and both agents now say outright that they
  judge and never fix the participant's work. (A deny rule on `../sandbox` would have been a hard
  guard, but none of the three forms tried blocks edits outside the project on CLI 2.1.314.)
- [fixed] After `/clear`, a skill created in that session is not listed (Claude Code behaviour):
  step ③ of the brief now says to restart claude (`/exit`, then `claude`), here and in the design's
  per-step loop (§5.2, §5.3), so every real step inherits it.
- [fixed] Result screens had stray 5- and 8-space indents (from the centred mockup): every line
  now starts at 2 spaces, the judge's 👍/👎/✨/💡 at 4.
- [fixed] Still too much printed (iteration 3): Claude Code re-indents any JSON output in the
  terminal, so a one-line JSON did not help. The conductor no longer calls `context` (both agents
  fetch it themselves, inside the collapsed subagent), and screens come back as plain text with
  the menu on one last `§MENU {…}` line. A gate now shows: one lead-in line, the collapsed agent,
  a short `record-gate` call, then the screen.
- [fixed] Too much printed in the dojo terminal: the gate agent saves its reply itself (inside the
  subagent), the conductor runs a bare `record-gate` (no heredoc), the tool prints one line of
  JSON, and the conductor is told to say as little as possible.
