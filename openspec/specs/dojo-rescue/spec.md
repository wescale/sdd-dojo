# dojo-rescue Specification

## Purpose
« Sauve-moi »: puts a stuck participant's sandbox on the known-good state of the current step
with the reference factory under their own prefix, without losing anything they made.

## Requirements

### Requirement: Show before doing
Rescue SHALL first show what it will install, move aside, overwrite and commit, as a tree plus
the exact commands, and SHALL change nothing until the participant confirms.

#### Scenario: Participant declines
- **WHEN** the rescue plan is shown and the participant chooses not to proceed
- **THEN** the sandbox and progress file are unchanged

### Requirement: Available immediately
Rescue SHALL be offered on the current step from the first brief, without a prior gate
attempt.

#### Scenario: Rescue before any attempt
- **WHEN** a participant opens a step and chooses 🛟 at once
- **THEN** the rescue plan is shown

### Requirement: Reference factory under the participant's prefix
Rescue of step N SHALL install the manifest components of steps 1 to N in order, renamed from
`ref-` to `<prefix>-` in paths and contents, with a later component replacing an earlier one at
the same target.

#### Scenario: Step 5 rescue
- **WHEN** a participant with prefix `dp` rescues step 5
- **THEN** `.claude/agents/dp-blindspot.md` exists, `.claude/skills/dp-plan/SKILL.md` is the step-5 version, and no `ref-` string remains in the installed files

### Requirement: Nothing lost
Every participant file that rescue replaces or deletes SHALL be kept under `.mine/step-N/` at the
same relative path, outside `.claude/`. `.mine/` SHALL be ignored by git without changing a
tracked file.

#### Scenario: Own plan skill kept
- **WHEN** the participant's `.claude/skills/dp-plan/` exists and step 1 is rescued
- **THEN** their version is at `.mine/step-1/.claude/skills/dp-plan/` and is not loaded as a skill

#### Scenario: Own change folder kept
- **WHEN** the participant's `.sdd/changes/t1-x/` differs from the snapshot
- **THEN** their files are under `.mine/step-1/.sdd/changes/t1-x/` and the snapshot's are in place

### Requirement: Snapshot applied and committed
Rescue SHALL apply `states/step-N` over the sandbox (keeping `.git`, `.claude`, `node_modules`,
`.mine` and the `.gitkeep` placeholder) and commit the result, so the next step starts from a
known-good state.

#### Scenario: Gate after rescue
- **WHEN** step N has been rescued
- **THEN** the step-N gate script passes on the sandbox and `git status` is clean

#### Scenario: Placeholder left in place
- **WHEN** step N is rescued in a sandbox that holds `.gitkeep`
- **THEN** `.gitkeep` is still at the sandbox root and is not under `.mine/`

### Requirement: Explain the difference
After a rescue, the dojo SHALL show the step's reference note and offer to compare the
participant's version, kept in `.mine/`, with the installed reference.

#### Scenario: Comparison chosen
- **WHEN** the participant accepts the comparison
- **THEN** `dojo-tutor` explains the main differences between `.mine/step-N/` and the installed skill
