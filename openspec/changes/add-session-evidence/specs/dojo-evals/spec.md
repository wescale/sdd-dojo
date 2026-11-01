# Spec Delta

## ADDED Requirements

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
