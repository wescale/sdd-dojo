# Spec Delta

## MODIFIED Requirements

### Requirement: Judge only after a pass
The `dojo-gate` agent SHALL run the runner first. On FAIL it SHALL return the checks and one
tip without judging. On PASS it SHALL apply the step's rubric and return
`judge: { quality, touch, good, missing, tip }`. When the session extract has sessions, a touch
SHALL count only if the participant asked for that rule in their own words or explicitly picked
it among other options skill-creator offered. With no session, or when the extract cannot be
obtained at all (command denied, failing or giving unusable output), the touch is judged from
the skill alone and the reply keeps the same shape: the session read never blocks the result.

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
