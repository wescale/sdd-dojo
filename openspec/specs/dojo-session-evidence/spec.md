# dojo-session-evidence Specification

## Purpose
Gives the judge evidence of what the participant asked for: a short, deterministic extract of
their Claude Code sessions in the sandbox, so that ⭐⭐⭐ rewards a rule the participant brought
and not one skill-creator added alone (design §5.5, §8.1).

## Requirements

### Requirement: Sandbox sessions found on disk
The dojo SHALL provide a session extract that reads the Claude Code session files of the
sandbox folder, in the Claude configuration folder of the machine, and keeps only the sessions
whose file mentions the step's skill name `<p>-<skill>`. Subagent transcripts SHALL be ignored.

#### Scenario: Build session of the skill
- **WHEN** the sandbox has one session that pasted « Utilise skill-creator pour créer un skill nommé "dp-implement" » and one that only planned T1 with `dp-plan`
- **THEN** the extract for `dp-implement` lists the first session and not the second

#### Scenario: Eval sandbox in the temp folder
- **WHEN** the sandbox path is a temp folder reached through a symlink (`/var/…` → `/private/var/…`)
- **THEN** the extract finds the sessions recorded under the resolved path

### Requirement: Session window
The extract SHALL keep only messages dated at or after a given start time (
the journey's `startedAt` in the dojo, the sandbox creation time in the evals). Without a start
time it SHALL keep every message.

#### Scenario: Session of an earlier journey
- **WHEN** a session mentioning `dp-implement` ended before the start time
- **THEN** the extract leaves it out

### Requirement: Only the participant's words
For each kept session, the extract SHALL list in time order the participant's typed or pasted
messages, the slash commands they ran with their arguments, and their answers to the questions
skill-creator asked (the question, then the option picked with the other options offered, or
the free text). It SHALL leave out
text injected by a skill or the harness, subagent hand-backs, tool results other than those
answers, and local command output.

#### Scenario: Injected skill text
- **WHEN** a session holds a user event marked as meta that carries skill-creator's instructions
- **THEN** that text is not in the extract

#### Scenario: Answer to skill-creator
- **WHEN** skill-creator asked « Où chercher les risques ? » and the participant picked « Ticket seul »
- **THEN** the extract shows that question, « Ticket seul » as the participant's answer, and the other options offered

#### Scenario: Free-text answer
- **WHEN** the participant answered a question with their own text instead of an option
- **THEN** the extract shows that text and marks it as free text

### Requirement: Short text output
The extract SHALL print plain text, one block per session (id, first and last time, Claude Code
version), one line or paragraph per message, with a bounded total size. When it drops older
messages to stay within the bound, it SHALL say how many.

#### Scenario: Long paste
- **WHEN** the sessions hold more text than the bound
- **THEN** the extract keeps the most recent messages whole and starts with the number of messages left out

### Requirement: Explicit absence of evidence
Reading the sessions SHALL be best effort: the extract SHALL never fail. When it finds no
usable session, or hits any error, it SHALL print « no session » with the reason and exit 0.
Unreadable lines or sessions SHALL be skipped and counted, never fatal; readable sessions are
kept.

#### Scenario: Sessions folder missing
- **WHEN** the Claude configuration folder has no folder for the sandbox
- **THEN** the extract prints « no session » with that reason and exits 0

#### Scenario: Unexpected error
- **WHEN** reading the sessions folder or a session file throws (permission denied, I/O error, a bug in the extractor)
- **THEN** the extract prints « no session » with a one-line reason and exits 0

#### Scenario: One session unreadable
- **WHEN** two sessions match and one of them cannot be read
- **THEN** the extract shows the readable one and says that one session was skipped

#### Scenario: Turned off
- **WHEN** `DOJO_SESSIONS=off` is set
- **THEN** the extract prints « no session: disabled » without reading any file

#### Scenario: Unknown format
- **WHEN** every line of a matching session lacks the fields the extract reads
- **THEN** the extract reports « no session » for an unknown format rather than an empty session

### Requirement: Judge only, never a gate
Only the judge SHALL use the extract. No gate check SHALL read session files, so a change of the
session format can never change a verdict.

#### Scenario: Sessions unreadable during a gate
- **WHEN** the session format changed and the extract finds nothing
- **THEN** the gate verdict and its checks are the same as with readable sessions

### Requirement: Judge input names the skill and the window
The input the conductor and the eval harness give the judge SHALL include the skill name
`<p>-<skill>` and the window start, so the judge can run the extract without reading the
progress file.

#### Scenario: Context during step 2
- **WHEN** the conductor prints the judge context for prefix `dp` at step 2
- **THEN** it includes `skill: "dp-implement"` and the window start

### Requirement: Dojo settings allow the judge's reads
The dojo's Claude Code settings SHALL allow, without a prompt, reading the Claude projects
folder and `git -C <sandbox> log` and `git -C <sandbox> show`, so that the judge works the same
in an interactive session and in a headless eval.

#### Scenario: Headless judge reads the diff
- **WHEN** the eval harness runs `dojo-gate` with `claude -p` on a step 2 sandbox
- **THEN** its `git -C … log` and `git -C … show` calls run without being denied
