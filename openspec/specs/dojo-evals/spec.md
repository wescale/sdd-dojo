# dojo-evals Specification

## Purpose
Shows, before the author plays a step, that its brief, gate and judge behave as intended:
seed-only factories fail, contract-following ones pass, own touches earn ⭐⭐⭐, the judge is
stable, and broken states fail (design §14).

## Requirements

### Requirement: Simulated participants at three levels
For a step, the harness SHALL build a skill headlessly with Opus from the brief's seed prompt at
three levels (seed only, seed plus contract, seed plus contract plus one own rule), run it on
the step's ticket in a fresh sandbox, and gate the result. The expectations are FAIL, at least
⭐, and ⭐⭐⭐.

#### Scenario: Seed-only factory passes
- **WHEN** the seed-only level passes the gate
- **THEN** the report marks it as a failed expectation (the seed gives too much away) and the harness exits 1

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
Adding evals for a step SHALL only require a per-step input file (base state, ticket, own rule,
mutations). The harness itself SHALL not change.

#### Scenario: Demo step
- **WHEN** the harness runs on the demo fixture step
- **THEN** all three eval kinds run from the demo's input file alone
