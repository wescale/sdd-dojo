# dojo-gates Specification

## Purpose
Decides whether a participant's step is done (deterministic script) and how good it is (Opus
judge), and returns one compact result the dojo can render and record (design §8.1).

## Requirements

### Requirement: One runner for every step
A single gate runner SHALL take a step number, a sandbox path and a prefix, run that step's
checks against the sandbox without running the participant's skill, and print
`{ step, verdict, checks: [{ id, ok, msg }] }` as JSON.

#### Scenario: Passing sandbox
- **WHEN** the runner is called for a step whose checks all pass
- **THEN** it prints `verdict: "PASS"` with every check `ok: true` and exits 0

#### Scenario: Failing sandbox
- **WHEN** one check fails
- **THEN** it prints `verdict: "FAIL"` with that check `ok: false` and a French `msg` saying what is missing, and exits 1

#### Scenario: Unknown step
- **WHEN** the step has no gate module
- **THEN** the runner prints `{ error }` and exits 2

### Requirement: Every check is blocking
The verdict SHALL be PASS only when every check passes. The judge SHALL NOT change the verdict.

#### Scenario: Judge dislikes a passing sandbox
- **WHEN** the script passes and the judge finds the quality poor
- **THEN** the verdict stays PASS with ⭐

### Requirement: Participant leftovers ignored
Gates SHALL ignore the sandbox's `.mine/` folder, where rescue keeps the participant's set-aside
files.

#### Scenario: Rescued sandbox
- **WHEN** `.mine/step-1/` holds an old change folder
- **THEN** no gate counts it as a change, a skill or a stray file

### Requirement: Judge only after a pass
The `dojo-gate` agent SHALL run the runner first. On FAIL it SHALL return the checks and one
tip without judging. On PASS it SHALL apply the step's rubric and return
`judge: { quality, touch, good, missing, tip }`.

#### Scenario: FAIL skips the judge
- **WHEN** the runner reports FAIL
- **THEN** the reply has no `judge` part and its tip addresses a failed check

#### Scenario: Own touch quoted
- **WHEN** the participant's skill holds a rule found in neither the step's seed prompt nor its contract, and quality is good
- **THEN** `judge.touch` quotes that rule

### Requirement: Rubric format
Each step with a judge SHALL have a rubric with a `## Qualité` section (criteria for ⭐⭐) and a
`## Touche perso` section. The judge SHALL receive the step's seed prompt and contract with it.

#### Scenario: Seed rule is not a touch
- **WHEN** the only notable rule in the skill comes from the seed prompt
- **THEN** `judge.touch` is null

### Requirement: Stars computed outside the model
Stars SHALL be computed from the reply, not stated by the agent: FAIL = 0, PASS = 1, PASS with
quality = 2, and PASS with quality and a touch = 3.

#### Scenario: Touch without quality
- **WHEN** the judge returns `quality: false` and a non-null `touch`
- **THEN** the recorded stars are 1

### Requirement: Reply validated against the script
A gate reply that is malformed, or whose verdict differs from a fresh runner result, SHALL NOT
be trusted. The runner result SHALL be recorded without the judge part, and the participant SHALL
be told they can re-gate.

#### Scenario: Agent claims PASS on a failing sandbox
- **WHEN** the agent returns PASS but the runner returns FAIL
- **THEN** FAIL with the runner's checks is recorded

### Requirement: Opus judge
The `dojo-gate` agent SHALL declare `model: opus`.

#### Scenario: Agent definition
- **WHEN** `dojo/.claude/agents/dojo-gate.md` is read
- **THEN** its frontmatter has `model: opus`
