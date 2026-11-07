# Spec Delta

## MODIFIED Requirements

### Requirement: One snapshot per step
`dojo/solutions/states/step-<n>/` SHALL exist for n = 1 to 5, one per checked step, and hold the
sandbox file tree at the end of that step, as a full tree rather than a patch. The bonus step has
no snapshot.

#### Scenario: Snapshot is self-contained
- **WHEN** `states/step-3/` is copied over a fresh copy of the sandbox template
- **THEN** the result is the sandbox as it was at the end of step 3

#### Scenario: No boss state
- **WHEN** `dojo/solutions/states/` is listed
- **THEN** it holds `step-1` to `step-5` only, and none of them has a `backlog/T3.md`

### Requirement: Produced by real Opus runs
Snapshots SHALL be produced by running the reference factory with Claude Code on Opus, not
written by hand. The only manual input allowed is answering `[OPEN]` items, and each answer
SHALL be recorded in the snapshot as a `[DECIDED]` item.

#### Scenario: Regeneration
- **WHEN** the build command runs with a logged-in `claude` CLI
- **THEN** it recreates `states/step-1/` to `states/step-5/` from the template and the reference factory, stopping for any `[OPEN]` item without a recorded answer

## ADDED Requirements

### Requirement: Each checked state meets its step contract
Each snapshot SHALL satisfy the file-level blocking checks of design §8.2 for its step and the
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

## REMOVED Requirements

### Requirement: Each state meets its step contract
**Reason**: It listed the boss state (step 6: T1 and T3 suites, T3 archived); replaced by *Each checked state meets its step contract*, the same contract for steps 1 to 5.
**Migration**: None; the step 1–5 checks are unchanged.
