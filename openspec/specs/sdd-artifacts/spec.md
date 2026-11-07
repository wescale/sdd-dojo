# sdd-artifacts Specification

## Purpose
The on-disk contract between the stages of an SDD factory in the sandbox: where each artifact
lives under `.sdd/` and what it must contain. The reference factory produces exactly this format,
and it satisfies every file-level blocking check of the step gates.

## Requirements

### Requirement: Change folder layout
A planned ticket SHALL live in `.sdd/changes/<id>-<slug>/`, where `<id>` is the lowercase ticket
id (`t1`) and `<slug>` a short kebab-case summary. The folder SHALL hold `proposal.md`,
`spec-delta.md` and `tasks.md`. Implement adds `notes.md`; review adds `review.md`.

#### Scenario: T1 planned
- **WHEN** T1 has been planned
- **THEN** exactly one folder matches `.sdd/changes/t1-*/` and it contains `proposal.md`, `spec-delta.md` and `tasks.md`

### Requirement: Needs your call section
`proposal.md` SHALL have a `## Needs your call` heading. Each item under it SHALL start with
`[OPEN]` (a question the ticket author must answer before implementation) or `[DECIDED]` (a choice
already made, with its reason). When there is nothing to ask, the section SHALL say so in one line.

#### Scenario: Blocking question
- **WHEN** the plan finds an ambiguity it cannot settle from the ticket, the code or `.sdd/specs/`
- **THEN** `proposal.md` lists it under `## Needs your call` as an `[OPEN]` item phrased as a question

#### Scenario: Question answered
- **WHEN** the ticket author answers an `[OPEN]` item
- **THEN** the item is rewritten as `[DECIDED]` with the answer, and no `[OPEN]` marker remains for it

### Requirement: Spec delta with WHEN/THEN scenarios
`spec-delta.md` SHALL name its domain on a `Domain: <domain>` line and contain at least two
scenarios, each under a `### Scenario: <title>` heading with at least one `WHEN` line and one
`THEN` line. Scenario titles SHALL be unique within the file.

#### Scenario: T1 delta
- **WHEN** T1's `spec-delta.md` is read
- **THEN** it declares a domain and has scenarios covering at least the unknown environment and the limit bounds

### Requirement: Tasks with validation commands
`tasks.md` SHALL list at least three tasks as Markdown checkboxes. Each task SHALL end with a
validation command in backticks, and every file path it cites SHALL exist in the sandbox or be
created by an earlier task of the same list.

#### Scenario: Task line
- **WHEN** a task line of `tasks.md` is read
- **THEN** it is a `- [ ]` or `- [x]` checkbox and ends with a backticked command such as `` `npm test` ``

#### Scenario: No invented path
- **WHEN** a task cites `src/routes/deploys.ts`
- **THEN** that file exists in the sandbox

### Requirement: Implementation notes
After implementation, `notes.md` SHALL exist in the change folder with a `## Deviations` section
listing every place the code departs from `tasks.md` or `spec-delta.md`, or stating that there
were none.

#### Scenario: Deviation recorded
- **WHEN** implementation had to change the approach of a task
- **THEN** `notes.md` names the task and explains the change under `## Deviations`

### Requirement: Review record
`review.md` SHALL contain one `## Pass <n>` block per review pass. Each block SHALL give every
`spec-delta.md` scenario title, verbatim, with a verdict `OK` or `KO`, and list findings labelled
`[CRIT]` or `[IMPT]`, or state that there are none. A pass with findings MAY lack a verdict for a
scenario that every later pass judges, since the fix may add the scenarios a finding asked for.

#### Scenario: Scenario verdicts
- **WHEN** a review pass is recorded
- **THEN** every scenario title from `spec-delta.md` appears in that pass with `OK` or `KO`

#### Scenario: Scenario added by a fix
- **WHEN** pass 1 asks for a missing scenario and the fix adds it to `spec-delta.md`
- **THEN** pass 1 may lack its verdict, and every later pass gives it `OK` or `KO`

#### Scenario: Labelled finding
- **WHEN** the reviewer reports a problem
- **THEN** it appears as a line starting with `[CRIT]` or `[IMPT]` and cites a file

### Requirement: Archived specs and changes
Archiving SHALL merge the change's scenarios into `.sdd/specs/<domain>/spec.md` (creating it if
needed, replacing scenarios with the same title) and move the change folder to
`.sdd/archive/<YYYY-MM-DD>-<id>-<slug>/`, leaving nothing in `.sdd/changes/` for that ticket.

#### Scenario: T1 archived
- **WHEN** T1 has been archived
- **THEN** `.sdd/specs/<domain>/spec.md` contains T1's scenario titles, `.sdd/archive/` has a `<date>-t1-*` folder, and no `.sdd/changes/t1-*` folder remains
