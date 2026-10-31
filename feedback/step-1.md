# Step 0 (setup) and step 1 (Plan): test note for the author

Play steps 0 and 1 as a participant would, from a fresh clone. Step 0 is new end to end
(welcome, prefix, setup plan, gate 00, big picture, how it works); step 1 is the first real step
of the factory. Write what you notice under **Feedback** at the end; I iterate from there.

Every screen's full text is in `dojo/.dojo/screens-step-1.txt` (regenerate it with
`npm run dojo -- screens --content .` from `dojo/`). Read it once before playing: wording, layout
and menus are easier to review there than mid-play.

## How to start

Your clone still has the foundations' demo journey and sandbox. Clear them first (nothing else
uses them):

```bash
# from the repo root
rm -rf sandbox dojo/.dojo/progress.json
```

Then follow the README, as a participant would:

```bash
cd dojo
npm ci
claude          # then type /dojo
```

To start over at any point: `rm -rf sandbox dojo/.dojo/progress.json`, then `/dojo`.
The demo step is still playable with `npm run dojo -- init --content fixtures/demo --prefix dp --force`
(on an existing `sandbox/`).

## What to try, and what to expect

| # | Try | Expect |
|---|---|---|
| 1 | Start `claude` in `dojo/` | Statusline `🥋 tape /dojo pour commencer` |
| 2 | `/dojo` | The welcome screen (banner, what we build, Opus warning), menu 🚀 On commence / ☕ Plus tard. Nothing is created yet |
| 3 | 🚀 | The prefix screen; option A is your initials from `git config user.name` (`dp`), B ↩️ Retour |
| 4 | Type `DP-1` in the free field | One line with the prefix rule, then the same prefix menu; nothing created |
| 5 | Type a question instead (« c'est quoi un préfixe ? ») | A short answer, then the same prefix menu |
| 6 | Pick `dp` | The setup plan: the tree (`sandbox/` ✨ NOUVEAU), the four commands (copy, `npm ci`, git init and commit as `dp`, `npm test`), « On lance ? » with ✅ Vas-y / ✏️ Changer de préfixe |
| 7 | ✏️ Changer de préfixe | Back to the prefix screen; no `sandbox/` and no `progress.json` |
| 8 | Pick `dp` again, then ✅ Vas-y | « ⏳ J'installe ton sandbox… », ~1 min, then the gate 00 checks all ✓ and ⚪ CEINTURE BLANCHE; menu ➡️ Suite / ☕ Pause. `cd ../sandbox && git log` shows one commit by `dp` |
| 9 | Before ➡️: in a shell, `cd dojo && CLAUDE_CONFIG_DIR=$(mktemp -d) npm run dojo -- setup-check`, then `/clear` and `/dojo` | « Bon retour », the gate 00 result with ✗ skill-creator and the `/plugin install skill-creator@claude-plugins-official` line; menu 🔁 J'ai installé, revérifie / 📋 Revoir le plan |
| 10 | 🔁 J'ai installé, revérifie | All ✓ again (nothing reinstalled) |
| 11 | ➡️ Suite, then ➡️ Suite | The big picture (pipeline, two terminals, ①–⑤ loop), then how it works; menu 🚀 C'est parti |
| 12 | 🚀 C'est parti | The step 1 brief: `dp-plan`, seven contract lines, the seed prompt to paste, ①–⑤; statusline `🥋 dp │ ⚪ Plan 1/1 │ ⭐ 0 │ 🏆 0` |
| 13 | Terminal 2: `cd sandbox && claude`, paste **only** the seed prompt, answer skill-creator; restart claude, `/dp-plan T1`; then ✅ in the dojo | FAIL, most likely on `needs-your-call`, `domain`, `tasks` or `change` (an uppercase `T1-…`); the brief is shown again above the checks |
| 14 | 🤔 three times | Hint 1 (compare contract and prompt), hint 2 (write each file's format into the skill), hint 3 (the rule list in one paragraph, then restart and rerun) |
| 15 | Add the contract to your skill (delete `.sdd/changes/t1-…` first), rerun, ✅ | PASS ⭐ or ⭐⭐, 🟡 CEINTURE JAUNE, 🩸 Premier sang (with only steps 0 and 1 in the content, also 🥋 Ceinture noire) |
| 16 | ⭐ Améliorer: add a rule of your own (e.g. the rejected alternative next to each `[DECIDED]`), rerun, ✅ | ⭐⭐⭐ with « ✨ Ta touche : « … » » |
| 17 | `/clear`, then `/dojo` | The same result screen and menu |
| 18 | Start over (`rm -rf sandbox dojo/.dojo/progress.json`), set up again, then 🛟 on step 1 | The rescue plan, then 🛟 ⭐ with `dp-plan` and `.sdd/changes/t1-list-environment-deploys/` installed |
| 19 | Start over, but create `sandbox/` yourself first (any change to `src/app.ts`), then set up | The plan says `sandbox/` is kept, skips the copy, and shows `rm -rf ../sandbox` without running it; your `src/app.ts` is unchanged |

## Known limits (by design, for this change)

- Steps 2–6 do not exist yet, so step 1 shows « ÉTAPE 1/1 » and its pass ends the journey
  (🥋 Ceinture noire comes with it).
- Gate 00 checks that skill-creator is installed, not that it is enabled.
- Setup needs the network for `npm ci`; on failure, the screen shows npm's last lines and offers
  « revérifie » after you fix it (for instance by running `npm ci` in `sandbox/` yourself).
- An existing `sandbox/` is never repaired or deleted: the plan shows the command to delete it.
- Contract lines are long and shown one per line, unwrapped.

## Eval report

`npm run evals -- --step 1`, Opus. Reports are in `dojo/evals/reports/` (gitignored), with every
session's log under `logs/`.

| Round | seed (FAIL) | contract (≥ ⭐) | own (⭐⭐⭐) | judge 3× | broken (11) | Result |
|---|---|---|---|---|---|---|
| 1 | ✓ FAIL `change` (`T1-…`) | ✗ FAIL `tasks` | ✗ FAIL `paths` | 0 · 0 · 0 (on a FAIL) | ✓ 11/11 | red |
| 2 | ✓ FAIL `change` (`T1-…`) | ✓ PASS ⭐⭐⭐ | ✓ PASS ⭐⭐⭐ | ✓ ⭐⭐⭐ ×3 | ✓ 11/11 | green |
| 3 | ✓ FAIL `change` (`T1-…`) | ✓ PASS ⭐⭐⭐ | ✓ PASS ⭐⭐⭐ | ✓ ⭐⭐⭐ ×3 | ✓ 11/11 | green |

Two green rounds in a row (CLI 2.1.316): the loop stops. Every seed-only run failed on an
uppercase `T1-…` folder, the gap the contract's « id en minuscules » line covers.

Round 1 fixes:
- `contract` planned `npm ci && npm test` as task 1: the eval sandbox had no `node_modules`, unlike a
  real sandbox after gate 00. The step 1 eval input now installs dependencies (`install: true`).
- `own` wrote its plan in French (« Créer `src/lib/limit.ts` »), and the path check only knew
  English creating verbs, so it called those files invented. The shared parser now reads French
  creating verbs (`créer`, `crée`, `créez`, not after `pas`/`jamais`). This is more lenient, so
  `solutions:check` still passes and the states need no rebuild.

Round 2 note: the `contract` skill earned ⭐⭐⭐. Its touch was « Tests come early (write the
failing tests for the scenarios, then implement) », a rule skill-creator added on its own, which
the rubric lists as an example touch. The judge cannot tell who wrote a rule. Author's decision
(2026-10-31): keep the rubric as is; a skill-creator suggestion the participant keeps is theirs.

## Feedback

Author play-through, 2026-10-31, stopped at the welcome screen:

- The conductor relays each screen through the model, then asks the menu with `AskUserQuestion`.
  On CLI 2.1.316 the model skipped the screen every time (raw output, then `state --file` + Read,
  then a "two separate messages" rule in the skill: three attempts, no screen). Only the menu
  showed.
- The welcome menu's 🚀 option now reads « On y va pour le SDD build ! »; `dojo.ts --file` writes
  a screen to `.dojo/screen.txt` (kept, used only by the welcome screen for now).
- Decision: move the dojo UI into a Claude Code mod, a band above the prompt that `dojo.ts` feeds,
  with the menu as buttons (a spike proved the band hides during `AskUserQuestion`, so the dialog
  goes). This is the change `add-dojo-band`.
- The play-through of steps 0 and 1 moves to `add-dojo-band`, on the new UI. Gates, content,
  setup and evals of this change are done and green (175 tests, `solutions:check`, evals 2 green
  rounds).
