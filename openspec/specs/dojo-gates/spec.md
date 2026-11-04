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
`judge: { quality, touch, good, missing, tip }`. With sessions in the extract, a touch SHALL
count only if the participant asked for that rule in their own words or picked it among other
options skill-creator offered, unless the rubric's `## Touche perso` says the third star needs no
rule of the participant's own. Without a usable extract, the skill alone SHALL decide the touch.
The tip SHALL aim at the next star only: about the `## Qualité` questions while quality is not
met, about the third star once it is.

#### Scenario: FAIL skips the judge
- **WHEN** the runner reports FAIL
- **THEN** the reply has no `judge` part and its tip addresses a failed check

#### Scenario: Own touch quoted
- **WHEN** the participant's skill holds a rule found in neither the step's seed prompt nor its contract, quality is good, and the participant asked for that rule in a session (in substance, possibly reworded by skill-creator)
- **THEN** `judge.touch` quotes that rule from the skill, and `good` names the participant's message that asked for it

#### Scenario: Rule added by skill-creator alone
- **WHEN** the extract has sessions and none of the participant's messages, free-text answers or picked options asks for the rule
- **THEN** `judge.touch` is null and the tip says the rule must come from the participant, without writing one

#### Scenario: Suggestion picked among options
- **WHEN** skill-creator offered several options and the participant picked the one that carries the rule
- **THEN** the touch counts and `good` names that answer

#### Scenario: Suggestion only confirmed
- **WHEN** skill-creator suggested the rule and the participant only answered « oui » or « ok », or picked the only option offered
- **THEN** `judge.touch` is null

#### Scenario: Dojo text pasted
- **WHEN** the only participant message holding the rule is a copy of the seed, the Brief, an Améliorer text or a hint
- **THEN** `judge.touch` is null

#### Scenario: No session found
- **WHEN** the extract reports « no session »
- **THEN** the judge decides the touch from the skill and the rubric alone, as before this change

#### Scenario: Extract unavailable
- **WHEN** the judge's sessions command is denied, fails, or prints something it cannot use
- **THEN** the judge decides the touch from the skill and the rubric alone and returns its usual `judge` part, with no error shown to the participant

#### Scenario: Tip at one star
- **WHEN** the gate passes with quality not met
- **THEN** the tip is about the first `## Qualité` question answered no, never about the third star

#### Scenario: Rubric without an own rule
- **WHEN** rubric 03's `## Touche perso` says the third star is the traceable loop, even taken from the Améliorer text
- **THEN** a loop pasted from that text counts as the touch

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
