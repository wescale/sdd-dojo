# rescue-snapshots Specification

## Purpose
Known-good sandbox states at the end of each workshop step, used by rescue to put a participant
back on track and by the gates as passing fixtures.

## Requirements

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

### Requirement: Participant-owned files excluded
A snapshot SHALL NOT contain `node_modules/`, `.git/` or `.claude/`. The factory comes from the
rescue manifest, the dependencies from `npm install`, and the history from the rescue commit.

#### Scenario: No factory in a state
- **WHEN** any snapshot is listed
- **THEN** it has no `.claude/`, `.git/` or `node_modules/` entry

### Requirement: Snapshots chain
Each snapshot SHALL be produced from the previous one (step 1 from the pristine template) by
running that step's reference components, so that step N+1 builds on exactly the state of step N.

#### Scenario: Unchanged files carry over
- **WHEN** step 4 changes only `.sdd/`
- **THEN** every file outside `.sdd/` in `states/step-4/` is identical to `states/step-3/`

### Requirement: Produced by real Opus runs
Snapshots SHALL be produced by running the reference factory with Claude Code on Opus, not
written by hand. The only manual input allowed is answering `[OPEN]` items, and each answer
SHALL be recorded in the snapshot as a `[DECIDED]` item.

#### Scenario: Regeneration
- **WHEN** the build command runs with a logged-in `claude` CLI
- **THEN** it recreates `states/step-1/` to `states/step-5/` from the template and the reference factory, stopping for any `[OPEN]` item without a recorded answer

### Requirement: Deterministic check command
A check command SHALL verify every snapshot against its step contract without calling a model,
print one line per check, and exit non-zero if any check fails.

#### Scenario: Corrupted snapshot
- **WHEN** a task box is unticked in `states/step-2/`
- **THEN** the check command reports that step-2 check as failed and exits non-zero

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
