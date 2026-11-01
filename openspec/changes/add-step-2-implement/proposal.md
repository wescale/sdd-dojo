# Proposal

## Why

Steps 0 and 1 are playable on the band (add-step-1-plan, add-dojo-band). The next step of the
factory is Implement (design §7, §8.2): the participant turns their T1 plan into committed,
tested code with a `<p>-implement` skill. This change builds that step with its gate, rubric,
band panels and evals, following the per-step loop of §14.

It is also the first step under the author's challenge rule (decided 2026-11-01). The seed
prompt plus the pasted Brief must earn ⭐ and no more. ⭐⭐ and ⭐⭐⭐ need real work from the
participant. In step 1, a pasted Brief earned ⭐⭐⭐ because skill-creator added rules on its own
that the rubric counted.

## What Changes

- **Step 2, Implement** (`dojo/steps/02-implement.md`): the French brief (objective, contract,
  seed prompt, ①–⑤ loop on T1), three hints toward ⭐, the required `## Bandeau` section
  (Déroulement ①–⑤ with `{prefix}` and `{ticket}`, then Brief: one goal line and the contract
  as `- ` lines), and a new `## Améliorer` section that tells the participant what ⭐⭐ and ⭐⭐⭐
  need. The band shows that section only after a PASS.
- **A simpler contract, so the paste stops at ⭐.** The skill has `name` and `description`, every
  box in `tasks.md` is ticked, test files changed, `npm test` and the hidden T1 acceptance suite
  are green, there is at least one commit after the plan, and the working tree is clean.
  Blocking on `[OPEN]` items and `notes.md` leave the contract on purpose. This departs from
  §8.2, where both are blocking checks.
- **⭐⭐: two points, announced after the first ⭐.** (1) The skill has an explicit first step that
  stops without changing anything while `proposal.md` still has an `[OPEN]` item. (2) Before it
  commits, the skill checks that every `spec-delta.md` scenario has a test that covers it, and
  each scenario does have one.
- **⭐⭐⭐: deviations and a coding rule of the participant's own.** `notes.md` with
  `## Deviations` is written. The skill also holds a coding rule of the participant's own: a
  clean-code principle stated with how it applies (KISS, YAGNI, SRP, cyclomatic complexity,
  comments…), a TypeScript rule, or a coverage requirement. Rubric 02 excludes what skill-creator
  adds on its own (test-first, tests after each task, stop after N failures, `tsc`, small
  commits, resume at the first unticked box, follow existing conventions).
- **Gate 02** (`gates/02.ts` + tests). Its checks are shared with the reference checker through
  `gates/lib/implement.ts`, so both define "implemented" the same way.
- **Rubric 02** (`rubrics/02.md`). `## Qualité` holds the two ⭐⭐ points as yes/no questions,
  each with a quote. `## Touche perso` requires `## Deviations` and an own coding rule.
- **Plan frozen, then 🔄 Rejouer.** On entering step 2, the dojo shows the command and, once the
  participant confirms, commits the plan (`dojo: plan T1`). A 🔄 Rejouer T1 button resets
  `src/`, `tests/` and `.sdd/` to that commit, so an improved skill can run again on the same
  plan without losing the skill.
- **The factory stays out of the app's git history.** The sandbox template ignores
  `.claude/skills/` and `.claude/agents/`, so a reset never removes a skill, and the clean-tree
  check ignores the factory.
- **Coverage in the template.** `@vitest/coverage-v8` and an `npm run test:coverage` script, so
  a coverage rule is usable. The `test` script stays unchanged.
- **Step 2 evals** (`evals/steps/02.ts`, `npm run evals -- --step 2`). Levels: `seed` → FAIL;
  `contract`, the band Brief pasted verbatim → exactly ⭐; `improve`, plus the ⭐⭐ text of
  `## Améliorer` → ⭐⭐; `own`, plus the ⭐⭐⭐ text and one own coding rule → ⭐⭐⭐. One extra run
  of the `improve` skill on a plan with an `[OPEN]` item must leave `src/` and `tests/`
  untouched. There are also broken copies of `states/step-2`, one per gate 02 check. The
  harness learns per-step levels and star expectations.
- **Band and gallery**: the new panels in `tools/panel.ts` (freeze plan, replay, Améliorer
  texts), and `screens --step 2` writes `.dojo/panels-step-2.txt`.
- **Reference material**: `ref-implement`, the rescue note `solutions/notes/step-2.md`, and
  `states/step-2`, updated if the new template or the contract requires it.
- **Author material**: `feedback/step-2.md` (test note, eval table, empty Feedback section).

Out of scope: steps 3–6, the facilitator kit, the leaderboard (§12). Steps 3 and 4 must not
require `notes.md`, because it is no longer a blocking check.

## Capabilities

### New Capabilities

- `dojo-step-implement`: step 2 content and checks. The brief, contract, seed, hints, the
  Améliorer texts, gate 02, rubric 02, freezing the plan, 🔄 Rejouer, and the step's eval input.

### Modified Capabilities

- `dojo-evals`: the participant levels and their expected stars are set per step. The contract
  level pastes the band Brief verbatim. An `improve` level is added. From step 2 the contract
  level must score exactly ⭐.
- `dojo-conductor`: *Step file format* gains an optional `## Améliorer` section and a `freeze`
  frontmatter key. *Gate result screen* shows the next star's Améliorer text on a PASS below
  ⭐⭐⭐.
- `dojo-setup`: the sandbox keeps the factory (`.claude/skills/`, `.claude/agents/`) out of
  git.
- `catalog-api`: *Self-contained setup* gains a coverage command.

## Impact

- New: `dojo/steps/02-implement.md`, `dojo/gates/02.ts` (+ test), `dojo/gates/lib/implement.ts`
  (+ test), `dojo/rubrics/02.md`, `dojo/evals/steps/02.ts`, `dojo/tools/checkpoint.ts`
  (+ test), `feedback/step-2.md`.
- Changed: `dojo/tools/content.ts`, `panel.ts`, `screens.ts`, `dojo.ts`, `gallery.ts`,
  `progress.ts`, `dojo/evals/run.ts` and `lib.ts` (+ README), `dojo/.claude/skills/dojo/SKILL.md`
  (action table), `dojo/sandbox-template/.gitignore`, `package.json` and `package-lock.json`,
  `solutions/tools/check-states.ts` (shared implement checks), `solutions/notes/step-2.md`,
  possibly `solutions/states/*` (the template's `package.json` and lockfile).
- The template's lockfile changes, so a sandbox set up before this change lacks the coverage
  package and the `.gitignore` lines. The author restarts with `npm run reset -- --yes`.
- Step 2 evals make real Opus runs (a build and a run per level, plus judge repeats). Gate 02 runs
  `npm test` and the acceptance suite, about 10–20 s.
