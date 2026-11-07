# Spec Delta

## MODIFIED Requirements

### Requirement: Sandbox sessions found on disk
The dojo SHALL provide a session extract that reads the Claude Code session files of the
sandbox folder, in the Claude configuration folder of the machine, and keeps only the sessions
whose file mentions the step's skill name `<p>-<skill>`. Subagent transcripts SHALL be ignored.

#### Scenario: Build session of the skill
- **WHEN** the sandbox has one session that pasted « Utilise skill-creator pour créer un skill nommé "dp-implement" » and one that only planned T1 with `dp-plan`
- **THEN** the extract for `dp-implement` lists the first session and not the second

#### Scenario: Eval sandbox in the temp folder
- **WHEN** the sandbox path is a folder reached through a symlink (`/var/…` → `/private/var/…`)
- **THEN** the extract finds the sessions recorded under the resolved path

### Requirement: Session window
The extract SHALL keep only messages dated at or after a given start time (the journey's
`startedAt` in the dojo). Without a start time it SHALL keep every message.

#### Scenario: Session of an earlier journey
- **WHEN** a session mentioning `dp-implement` ended before the start time
- **THEN** the extract leaves it out

### Requirement: Judge input names the skill and the window
The input the conductor gives the judge SHALL include the skill name `<p>-<skill>` and the window
start, so the judge can run the extract without reading the progress file.

#### Scenario: Context during step 2
- **WHEN** the conductor prints the judge context for prefix `dp` at step 2
- **THEN** it includes `skill: "dp-implement"` and the window start

### Requirement: Dojo settings allow the judge's reads
The dojo's Claude Code settings SHALL allow, without a prompt, reading the Claude projects
folder and `git -C <sandbox> log` and `git -C <sandbox> show`, so that the judge never stops the
gate on a permission question.

#### Scenario: Headless judge reads the diff
- **WHEN** `dojo-gate` judges a step 2 sandbox
- **THEN** its `git -C … log` and `git -C … show` calls run without a permission prompt
