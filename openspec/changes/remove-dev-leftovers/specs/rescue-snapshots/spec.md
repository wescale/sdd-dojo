# Spec Delta

## MODIFIED Requirements

### Requirement: Each checked state meets its step contract
Each snapshot SHALL satisfy the file-level blocking checks of its step's gate and the
`sdd-artifacts` contract. Code-changing states (2 and 3) SHALL have a green `npm test`.

#### Scenario: Step 2 state
- **WHEN** `states/step-2/` is installed and checked
- **THEN** `npm test` is green, the T1 acceptance suite passes, every box in T1's `tasks.md` is ticked, and `notes.md` exists

#### Scenario: Step 5 state
- **WHEN** `states/step-5/` is checked
- **THEN** a `.sdd/changes/t2-*/proposal.md` exists whose `## Needs your call` has an `[OPEN]` item mentioning `release-notes`

#### Scenario: Boss contract gone
- **WHEN** the check command runs on every state
- **THEN** it checks steps 1 to 5, and no check runs the T3 suite
