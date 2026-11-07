# dojo-evals Specification

## Purpose
Shows, before the author plays a step, that its brief, gate and judge behave as intended:
seed-only factories fail, contract-following ones pass, own touches earn ⭐⭐⭐, the judge is
stable, and broken states fail (design §14).

## Requirements

### Requirement: Simulated participants at three levels
For a step, the harness SHALL build a skill headlessly with Opus from the brief's seed prompt at
each of the step's levels, run it on the step's ticket in a fresh sandbox, and gate the result.
The default levels are seed only (FAIL), seed plus the band Brief pasted verbatim (`contract`,
⭐ or ⭐⭐), and seed plus Brief plus one own rule (`own`, ⭐⭐⭐). A step MAY add an `improve`
level, narrow each level's expected stars, choose which levels it plays, and mark levels as
run-only: a run-only level builds nothing and runs the skill the base already holds. When a
level's additions ask to change another skill of the factory (e.g. `<p>-plan` at step 4), the
build SHALL draft that skill whole next to the step's skill, and the harness SHALL install it in
place of the existing one before the run. A drafted skill SHALL also replace the step's own skill
when the base already held it (step 5 improves `<p>-plan`), and a drafted agent file SHALL be
installed under `.claude/agents/`.

#### Scenario: Seed-only factory passes
- **WHEN** the seed-only level passes the gate
- **THEN** the report marks it as a failed expectation (the seed gives too much away) and the harness exits 1

#### Scenario: Pasted Brief earns two stars on step 2
- **WHEN** step 2 expects exactly ⭐ at the contract level and the contract-level skill scores ⭐⭐
- **THEN** the report marks the contract level as failed and the harness exits 1

#### Scenario: Improve level
- **WHEN** a step declares an `improve` addition
- **THEN** the harness builds a fourth participant from seed, Brief and that addition, and checks it against the step's expected stars for `improve`

#### Scenario: Another skill changed
- **WHEN** the step 4 pasted level drafts `skill-draft/ev-archive/` and `skill-draft/ev-plan/`
- **THEN** both are installed under `.claude/skills/`, `ev-plan` replacing the base's one, before `/ev-archive T1` runs

#### Scenario: Run-only level
- **WHEN** step 5's `contract` level runs
- **THEN** no build session runs, `/ev-plan T2` runs with the base's `ev-plan`, and the report shows the level as run-only

#### Scenario: Step's own skill improved, with an agent
- **WHEN** step 5's improve level drafts `skill-draft/ev-plan/` and `skill-draft/agents/ev-blindspot.md`
- **THEN** `ev-plan` replaces the base's one and `.claude/agents/ev-blindspot.md` exists before `/ev-plan T2` runs

### Requirement: Judge stability
The harness SHALL gate the same contract-level sandbox three times and SHALL require the same
stars each time.

#### Scenario: Disagreement
- **WHEN** the three runs give ⭐⭐, ⭐⭐ and ⭐
- **THEN** the report shows all three results and marks judge stability as failed

### Requirement: Broken states fail
For each declared mutation of a step's reference state, the gate script SHALL return FAIL with
the expected check id. This eval SHALL need no model.

#### Scenario: Task without a command
- **WHEN** a mutation removes the validation command from one task
- **THEN** the runner fails that step's tasks check

### Requirement: Isolated from the authoring repo
Simulated participant sessions SHALL run in temporary sandboxes outside the repository, so the
authoring `.claude/` and `openspec/` cannot influence them.

#### Scenario: Temp sandbox location
- **WHEN** the harness creates a sandbox
- **THEN** its path is not inside the repository

### Requirement: Report
Every run SHALL write a machine-readable report (per eval: expected, actual, stars, timings,
whether skill-creator was used) and print a summary table. It SHALL exit non-zero when any
expectation fails.

#### Scenario: All green
- **WHEN** every expectation is met
- **THEN** the table shows each eval as passing and the harness exits 0

### Requirement: Step-agnostic
Adding evals for a step SHALL only require a per-step input file (base state, ticket, level
additions, expected stars, mutations, optional extra checks). The harness itself SHALL not
change.

#### Scenario: Demo step
- **WHEN** the harness runs on the demo fixture step
- **THEN** all three eval kinds run from the demo's input file alone

### Requirement: Level texts from the step file
The contract level SHALL paste the step's band Brief (goal line and contract lines) verbatim, as
a participant copies it. The `improve` and `own` levels SHALL paste the step's Améliorer texts
verbatim when the step has them, so the evals test what the participant reads.

#### Scenario: Step 2 own level
- **WHEN** the own level is built for step 2
- **THEN** its prompt holds the seed, the band Brief, the ⭐⭐ and ⭐⭐⭐ Améliorer texts and the step's own coding rule

### Requirement: Behaviour check on a variant sandbox
A step's input MAY declare a run of one level's skill on a mutated copy of its base, with a
check on the result. The harness SHALL report it as its own eval.

#### Scenario: Stop on an open item
- **WHEN** the step 2 improve-level skill runs on a plan where one item is `[OPEN]`
- **THEN** the eval passes only if `src/` and `tests/` are unchanged and no box is ticked

### Requirement: Pasted level
For a step with `## Améliorer`, the harness SHALL build a `pasted` participant from the seed, the
Brief and every Améliorer text, without any own rule, and expect ⭐⭐ by default. The step's input
MAY narrow that expectation.

#### Scenario: Step 2 pasted level
- **WHEN** the step 2 evals run
- **THEN** the `pasted` participant scores ⭐⭐, and ⭐⭐⭐ is a failed expectation

#### Scenario: Step without Améliorer
- **WHEN** the step 1 evals run
- **THEN** there is no `pasted` participant

### Requirement: Judge sees the build sessions
The harness SHALL give the judge the skill name and the time the sandbox was created as the
window start, so that the headless build sessions serve as the participant's sessions. It SHALL
keep the sessions on disk (no option that disables session persistence).

#### Scenario: Contract level with a rule from skill-creator
- **WHEN** the contract-level skill holds a rule that is in no part of the build prompt
- **THEN** the judge returns no touch and the level stays below ⭐⭐⭐

#### Scenario: Own level
- **WHEN** the own-level build prompt holds the step's own rule and the skill applies it
- **THEN** the judge quotes it as the touch and the level scores ⭐⭐⭐
