# Proposal

## Why

The foundations (archived 2026-10-30) run only a demo step, started by hand with `init`. A
participant cannot yet go from `/dojo` to a sandbox and a first real step. This change adds
step 0 (welcome and setup, design §5.2 ①–④ and §5.3 "Setup") and step 1, Plan (§5.3 "Step
brief", §7, §8.2), the first step of the factory. It follows the per-step build loop in §14.

## What Changes

- **Step 0, welcome and setup.** When there is no journey yet, `/dojo` shows a welcome screen
  (banner, what we build in 1h30, Opus requirement). The participant picks a factory prefix
  (initials suggested from `git config user.name`, or a typed prefix). The dojo then shows the
  tree it will create and the exact commands, asks « On lance ? », and only then runs the setup
  operation: copy `sandbox-template/` to `../sandbox` without `node_modules`, `npm ci`,
  `git init` and an initial commit, `npm test`. It creates `progress.json` and runs **gate 00**.
  On a pass, it shows the big-picture screen and the how-it-works screen, then the step 1 brief.
  An existing `../sandbox` is never deleted: it is checked as is, and the screen shows the
  command to delete it yourself for a fresh start.
- **Gate 00** (`gates/00.ts`): the sandbox exists with the template's files, it is a git repo
  with an initial commit, `node_modules` is present, `npm test` is green, the prefix is valid,
  the sandbox pins Opus, and **skill-creator is installed**. If skill-creator is missing, the
  check fails and the screen shows the install command. Step 0 has no rubric and no stars, and
  it earns ⚪.
- **Step 1, Plan** (`steps/01-plan.md`): the brief in French (objective and why, contract, seed
  prompt to paste, the ①–⑤ loop on T1) and three hints.
- **Gate 01** (`gates/01.ts`), blocking: `<p>-plan/SKILL.md` has `name` and `description` ·
  exactly one `.sdd/changes/t1-<slug>/` with `proposal.md`, `spec-delta.md`, `tasks.md` · a
  `## Needs your call` section whose items all start with `[OPEN]` or `[DECIDED]` · a `Domain:`
  line · ≥ 2 unique `### Scenario:` blocks with WHEN and THEN · ≥ 3 checkbox tasks, each ending
  with a backticked command · every path cited in `tasks.md` exists. The markers and the
  `Domain:` line go beyond §8.2 on purpose. Step 2 blocks on `[OPEN]` items and step 4 archives
  by domain, and a finished step's contract is locked (§14), so they are required from step 1.
  Plan checks shared with the reference checker move to `gates/lib/`, so both use the same
  definition of "passing".
- **Rubric 01** (`rubrics/01.md`): quality (scenarios cover the unknown environment and the
  limit bounds, tasks cite the right files and can be done one by one, the skill is generic) and
  own touch.
- **Step 1 evals** (`evals/steps/01.ts`): base template, ticket T1, one own rule, and broken
  copies of `states/step-1`, one per gate 01 check.
- **Conductor**: `/dojo` with no journey starts step 0 instead of pointing to the demo, and maps
  the new setup actions. The step file format gains a setup kind.
- **Root `README.md`** (French, minimal, §4): prerequisites (Node ≥ 20, git, Claude Code Teams,
  Opus, skill-creator), then `cd dojo && npm ci && claude` and `/dojo`.
- **Author material**: `feedback/step-1.md` test note and the full screen text of steps 0 and 1
  for review.

Out of scope: steps 2–6 and their achievements, the facilitator kit and slides, the leaderboard
(§12). States are rebuilt only if gate 01 fails on `states/step-1` (§14, point 4).

## Capabilities

### New Capabilities

- `dojo-setup`: step 0, from the welcome screen, prefix choice, setup plan and confirmation, the
  setup operation and gate 00, to the big-picture and how-it-works screens and resume during
  setup. Also the root README that leads to `/dojo`.
- `dojo-step-plan`: step 1 content and checks: brief, contract, seed prompt, hints, gate 01,
  rubric 01, and the step's eval input.

### Modified Capabilities

- `dojo-conductor`: *Single entry point* (no journey now starts step 0) and *Step file format*
  (a setup kind with its own sections).

## Impact

- New: `dojo/steps/00-setup.md`, `dojo/steps/01-plan.md`, `dojo/gates/00.ts`, `dojo/gates/01.ts`
  (plus tests), `dojo/gates/lib/plan.ts`, `dojo/rubrics/01.md`, `dojo/evals/steps/01.ts`,
  `dojo/tools/setup.ts`, `README.md`, `feedback/step-1.md`.
- Changed: `dojo/tools/dojo.ts`, `content.ts`, `screens.ts`, `gallery.ts`,
  `.claude/skills/dojo/SKILL.md`, the SessionStart hook (warns when `dojo/node_modules` is
  missing), `solutions/tools/check-states.ts` (imports the shared plan checks;
  `npm run solutions:check` must still pass).
- The real content root (`.`) now has steps, so `/dojo` on a fresh clone starts the workshop. The
  demo stays playable with `init --content fixtures/demo`.
- Setup needs network access for `npm ci`. Step 1 evals use real Opus runs. Gate 00 and gate 01
  tests do not.
