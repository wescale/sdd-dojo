# Spec Delta

## ADDED Requirements

### Requirement: Rubric 02 own touch asked by the participant
On top of `notes.md` with `## Deviations` and the rule seen in the diff, rubric 02's own touch
SHALL require, when the session extract has sessions, that the participant asked for the coding
rule themselves. A coding rule skill-creator added alone SHALL NOT count, even when it is applied.

#### Scenario: Coverage rule invented by skill-creator
- **WHEN** the participant pasted the Brief and both Améliorer texts, skill-creator added « couverture ≥ 80 % », `notes.md` has `## Deviations`, and the extract has the build session
- **THEN** the judge returns no touch and the step gets ⭐⭐ at most

#### Scenario: Typed coding rule
- **WHEN** the participant typed « pas de `any` dans le code » in the build session, the skill holds that rule, the diff respects it and `notes.md` has `## Deviations`
- **THEN** the judge quotes the rule as the touch

### Requirement: ⭐⭐⭐ text says the rule comes from the participant
The ⭐⭐⭐ text of step 2's `## Améliorer` SHALL say, in at most 70 columns per line, that the
coding rule must be asked by the participant in Terminal 2 and that a rule skill-creator adds
alone does not count.

#### Scenario: ⭐ Améliorer panel
- **WHEN** gate 02 passes with ⭐ and the participant opens ⭐ Améliorer
- **THEN** the ⭐⭐⭐ text includes that line
