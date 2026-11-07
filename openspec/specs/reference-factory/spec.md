# reference-factory Specification

## Purpose
The reference SDD factory shipped in `dojo/solutions/`: the `ref-*` skills and agents that rescue
installs, that produce the rescue snapshots, and that show the facilitator what a passing factory
looks like at each step.

## Requirements

### Requirement: One component per factory role
The reference factory SHALL provide `ref-plan`, `ref-implement`, `ref-review` and `ref-archive`
as skills (`SKILL.md` with `name` and `description` frontmatter), and `ref-reviewer` and
`ref-blindspot` as subagents. Every skill and agent SHALL pin `model: opus`. There SHALL be no
reference component for the bonus step.

#### Scenario: Valid frontmatter
- **WHEN** any reference `SKILL.md` or agent file is parsed
- **THEN** its frontmatter has `name` equal to its folder or file name, a non-empty `description`, and `model: opus`

#### Scenario: No auto or retro reference
- **WHEN** `dojo/solutions/skills/` is listed
- **THEN** it holds `ref-plan`, `ref-implement`, `ref-review` and `ref-archive` only

### Requirement: Prefix substitution yields a consistent factory
Every reference to a factory component SHALL use the literal `ref-` prefix, and the string `ref-`
SHALL appear nowhere else in the reference files. Replacing `ref-` with `<p>-` in file names and
contents SHALL yield a factory whose components all resolve to each other.

#### Scenario: Renamed to a participant prefix
- **WHEN** every `ref-` in the solution files and names is replaced with `dp-`
- **THEN** each component named inside a skill or agent (e.g. `dp-reviewer` in `dp-review`) exists among the renamed files, and no `ref-` remains

### Requirement: Generic, not ticket-specific
The reference skills and agents SHALL take the ticket id as input and SHALL NOT name an
endpoint, field, file or rule of the Catalog app. A ticket id MAY appear only as an example of
the input format.

#### Scenario: No Catalog knowledge baked in
- **WHEN** the reference files are searched for `currentVersion`, `release-notes`, `environments`, `deploys` or `limit` as whole words
- **THEN** there is no match

### Requirement: Plan
`ref-plan` SHALL read `backlog/<id>.md`, explore the code and the existing `.sdd/specs/`, and
write a change folder that meets the `sdd-artifacts` contract. It SHALL raise an `[OPEN]` item
only for an ambiguity the ticket, the code and the archived specs do not settle.

#### Scenario: Archived conventions reused
- **WHEN** `ref-plan` plans a ticket that refers to conventions already in `.sdd/specs/`
- **THEN** the proposal or spec-delta cites the archived spec file it follows

### Requirement: Implement
`ref-implement` SHALL refuse to start while `proposal.md` has an `[OPEN]` item, telling the user
which ones. Otherwise it SHALL execute the tasks in order, run each task's validation command,
tick the box once it passes, write `notes.md`, and commit locally with `npm test` green.

#### Scenario: Open item blocks
- **WHEN** `ref-implement` runs on a change whose proposal still has an `[OPEN]` item
- **THEN** it changes no file and lists the open questions

#### Scenario: Clean finish
- **WHEN** `ref-implement` completes a change
- **THEN** all boxes in `tasks.md` are ticked, `notes.md` exists, the working tree is clean, and `npm test` is green

### Requirement: Review loop in a fresh context
`ref-review` SHALL dispatch `ref-reviewer` as a subagent, which reads only the ticket, the change
folder and the code, never the implementing conversation. `ref-review` SHALL record each pass in
`review.md`, fix `[CRIT]` and `[IMPT]` findings, commit the fixes, and stop after a clean pass or
3 passes. Findings of the third pass SHALL NOT be fixed, since no reviewer would check the fix.

#### Scenario: Findings fixed
- **WHEN** a pass reports a `[CRIT]` finding
- **THEN** `ref-review` fixes it, commits, and runs another pass with a new reviewer subagent

#### Scenario: Loop bound
- **WHEN** the third pass still has findings
- **THEN** `ref-review` commits `review.md` without fixing them, stops, and reports them to the user instead of continuing

### Requirement: Archive
`ref-archive` SHALL refuse a change whose tasks are not all ticked. Otherwise it SHALL archive it
as the `sdd-artifacts` contract defines and commit the result.

#### Scenario: Unfinished change
- **WHEN** `ref-archive` runs on a change with an unticked task
- **THEN** it moves nothing and names the unticked tasks

### Requirement: Blindspot pass
`ref-blindspot` SHALL search the repository for consumers and assumptions the planned change
could break, beyond what the ticket mentions, and return each one with evidence (path and
symbol). The step-5 `ref-plan` SHALL dispatch it before writing `proposal.md` and turn each
finding it cannot settle into an `[OPEN]` item.

#### Scenario: Untested consumer surfaced
- **WHEN** a field that the ticket renames is read by a file that no test covers
- **THEN** the blindspot report cites that file and symbol, and the plan raises an `[OPEN]` question for the ticket author

### Requirement: Step-specific versions
Components that change between steps SHALL exist once per version, and the plan version used
before step 5 SHALL NOT mention blind spots or dispatch `ref-blindspot`.

#### Scenario: Step 1 plan is blindspot-free
- **WHEN** the step-1 version of `ref-plan` is read
- **THEN** it contains no reference to `ref-blindspot`, blind spots, or downstream consumers

### Requirement: Rescue manifest
`dojo/solutions/` SHALL include a manifest that lists, for each step 1–5, the components to
install (source path and target path relative to the sandbox, with the `ref-` prefix) and the
snapshot to apply.

#### Scenario: Step 5 rescue
- **WHEN** the manifest entry for step 5 is read
- **THEN** it installs `ref-blindspot` and the step-5 `ref-plan`, and points to `states/step-5/`

#### Scenario: No step 6 entry
- **WHEN** the manifest is read
- **THEN** it has entries for steps 1 to 5 only

### Requirement: Rescue explanations in French
For each step, `dojo/solutions/notes/step-<n>.md` SHALL explain in French, in under 30 lines,
what the reference component does and the choices behind it, so rescue can say what the
reference does differently.

#### Scenario: Step 3 note
- **WHEN** `notes/step-3.md` is read
- **THEN** it explains in French why the reviewer runs in a fresh context and how the loop stops
