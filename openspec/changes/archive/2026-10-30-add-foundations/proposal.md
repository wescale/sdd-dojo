# Proposal

## Why

Design §14 builds the workshop one step at a time, with each step change adding its gate and its
dojo screens together. That only works if the machinery every step shares exists first and is
proven: the gate runner and judge (§8.1), the `/dojo` conductor and its menus (§5.1–5.3),
progress, stars, belts and achievements (§5.5–5.6), rescue (§5.4), and the `claude -p` eval
harness (§14). This change builds that machinery and proves it on a fixture step. It ships no
real step, so `add-step-1-plan` only has to add content: briefs, gates, rubrics and eval
fixtures.

## What Changes

- **Gate runner** `dojo/gates/run.ts <step> <sandbox> <prefix>`: loads the step's gate module
  and prints the §8.1 JSON (`verdict`, `checks`). The markdown and plan parsers from
  `solutions/tools/lib.ts` move to `dojo/gates/lib/`, which the reference checker
  (`check-states.ts`) also imports, so "passing" has one definition.
- **`dojo-gate` agent** (Opus): runs the gate script and, if it passes, applies the step rubric
  as the judge (quality → ⭐⭐, the participant's own touch → ⭐⭐⭐). It returns the compact JSON.
  The judge never blocks a step. This change also fixes the rubric format.
- **Deterministic dojo tool** `dojo/tools/dojo.ts`: owns `progress.json` (§5.6), renders every
  screen from the step files, records gate results, and computes stars (best result kept while
  the step is current), belts, hints, attempts and achievements (data-driven engine in
  `achievements.json`). The model never does the bookkeeping.
- **`/dojo` conductor skill**: a thin shell around the tool. It resumes from `progress.json`,
  prints each screen verbatim, offers the menu (A gate · B hint · C rescue · D progress ·
  « …ou pose-moi une question »), re-displays the same menu after a question, and applies the
  solution policy.
- **Hints**: three levels per step, read from the step file and counted. They never cost stars.
- **Rescue** (§5.4): shows the plan and asks for confirmation, then installs the reference
  components for steps 1..N renamed to the participant's prefix, sets the participant's files
  aside under `sandbox/.mine/step-N/` (nothing lost), applies the snapshot and commits it, and
  records the step as 🛟 with a fixed ⭐.
- **`dojo-tutor` agent** (Opus, read-only): answers questions that need the participant's
  sandbox files. It never gives solutions and also explains, after a rescue, how the reference
  differs from the participant's version.
- **Dojo session setup**: `dojo/.claude/settings.json` (Opus, statusline, SessionStart hook,
  tool allowlist, `additionalDirectories: ["../sandbox"]`, no read access to `solutions/`), the
  statusline with the `⚠ modèle ≠ Opus` warning (§9), and the SessionStart hook.
- **Step and rubric file formats**: `steps/NN-<name>.md` (brief, contract, seed prompt, 3 hints)
  and `rubrics/NN.md`. They are proven by a **demo fixture step** under `dojo/fixtures/demo/`
  that the shipped step list never shows.
- **Eval harness** `dojo/evals/`: simulated participants built with `claude -p` at three levels
  (seed only → FAIL, contract → ⭐/⭐⭐, own rule → ⭐⭐⭐), the same sandbox judged 3× (stars must
  agree), and deliberately broken copies of a state (must FAIL), with a report. It runs outside
  the repo so the authoring `.claude/` cannot leak in. Here it runs on the demo step.

Out of scope, left to the step changes: every real step file, gate, rubric and eval fixture;
the welcome, setup, big-picture and how-it-works screens and the setup operation itself
(`add-step-1-plan`); step-specific achievements and the step-5 reveal; the full FINISH screen
(`add-step-6-boss`).

## Capabilities

### New Capabilities

- `dojo-gates`: the gate runner, its JSON output, the verdict rule, the `dojo-gate` agent and
  judge contract, and the rubric format.
- `dojo-progress`: `progress.json`, stars and best-result rules, belts, hints and attempt
  counters, the achievement engine and the statusline.
- `dojo-conductor`: the `/dojo` skill, the step file format, the screens and menus, resume,
  free questions, the solution policy, hints, the tutor agent and the dojo session settings.
- `dojo-rescue`: the rescue operation, from plan and confirmation to install, preserve, apply,
  commit and record.
- `dojo-evals`: the `claude -p` eval harness and its three eval kinds.

### Modified Capabilities

None. `rescue-snapshots` and `reference-factory` are used as is: rescue reads the manifest and
the states they already specify. Moving the parsers changes no checker behavior.

## Impact

- New: `dojo/.claude/` (settings, `skills/dojo/`, `agents/dojo-gate.md`, `agents/dojo-tutor.md`,
  `hooks/`), `dojo/gates/run.ts` and `gates/lib/`, `dojo/tools/`, `dojo/evals/`,
  `dojo/fixtures/demo/`, `dojo/achievements.json`, plus a gitignore entry for
  `dojo/.dojo/`.
- Moved: `solutions/tools/lib.ts` (and its tests) → `gates/lib/`, with `check-states.ts` and
  `build-states.ts` updated to import from there. `npm run solutions:check` must still pass.
- `dojo/package.json` gains scripts (`test`, `gate`, `dojo`, `evals`). No new runtime
  dependencies.
- Evals need a local, logged-in `claude` CLI and use real Opus runs. Unit tests do not.
- Nothing is added at the repo root (§4).
