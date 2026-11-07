# Spec Delta

## MODIFIED Requirements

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
