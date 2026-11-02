# Spec Delta

## MODIFIED Requirements

### Requirement: Rubric 01
The step 1 rubric SHALL ask yes/no questions with quoted evidence. Quality: the scenarios cover
the unknown environment and the limit bounds, the tasks cite the files the change touches and
can be done one at a time, and the skill is generic (an example taken from T1 does not count
against it). Own touch: a rule from neither the seed nor the contract that changes the plan, and
that the participant asked for in their sandbox sessions when the session extract has any.

#### Scenario: Hardcoded ticket
- **WHEN** the skill always reads `backlog/T1.md`
- **THEN** the judge answers no on genericity and the step gets at most ⭐

#### Scenario: Two alternatives added by skill-creator
- **WHEN** the skill requires two argued alternatives per decision, the extract has the build session, and the participant only pasted the seed and the Brief
- **THEN** the judge returns no touch

#### Scenario: Two alternatives asked by the participant
- **WHEN** the participant typed « pour chaque décision, donne deux alternatives argumentées » in the build session and the skill holds that rule
- **THEN** the judge quotes the rule as the touch
