# dojo-setup Specification

## Purpose

Step 0 of the SDD Dojo: takes a participant from a fresh clone and `/dojo` to a working sandbox,
a chosen prefix and the first step's brief, showing every file operation before running it
(design §5.1–5.3).

## Requirements

### Requirement: Welcome when no journey exists
When `/dojo` runs and no progress file exists, the dojo SHALL show a welcome screen in French
(banner, what the participant builds in 1h30, the Opus requirement) and a menu that starts the
setup.

#### Scenario: Fresh clone
- **WHEN** a participant types `/dojo` for the first time
- **THEN** the welcome screen is shown with a menu offering to start, and no file is created

### Requirement: Prefix choice
Before any file operation, the participant SHALL choose a factory prefix. The menu SHALL suggest
initials derived from the git user name, and accept a typed prefix. A prefix SHALL be 2 to 6
lowercase letters or digits, start with a letter, and not be `ref`.

#### Scenario: Suggested initials
- **WHEN** `git config user.name` is « Dmytro Podyachiy »
- **THEN** the prefix menu suggests `dp`

#### Scenario: Invalid prefix typed
- **WHEN** the participant types `DP-1`
- **THEN** the dojo explains the rule in one line and asks again, and nothing is created

### Requirement: Show the setup before running it
After the prefix is chosen, the dojo SHALL show the tree it will create and the exact commands it
will run, and SHALL run nothing until the participant confirms. The participant SHALL be able to
go back and change the prefix.

#### Scenario: Plan then confirm
- **WHEN** the prefix `dp` is chosen
- **THEN** the screen lists the `sandbox/` tree and the commands (copy without `node_modules`, `npm ci`, `git init` and the initial commit, `npm test`), and asks « On lance ? »

#### Scenario: Changed mind
- **WHEN** the participant picks « changer de préfixe » on that screen
- **THEN** no file is created and the prefix menu is shown again

### Requirement: Setup operation
On confirmation, the setup SHALL copy `dojo/sandbox-template/` to `../sandbox` without
`node_modules`, install dependencies from the lockfile, create a git repo with one initial
commit (prefix as committer name), create the progress file with the prefix, then run gate 00.

#### Scenario: Clean setup
- **WHEN** the participant confirms and `../sandbox` does not exist
- **THEN** `../sandbox` holds the template, its `git log` has exactly one commit, and gate 00 runs

### Requirement: Existing sandbox kept
The setup SHALL never delete or overwrite an existing `../sandbox`. If one exists, the plan SHALL
say so, skip the copy, run only the missing steps (dependencies, git repo), and show the command
the participant can run to delete it for a fresh start.

#### Scenario: Sandbox already there
- **WHEN** `../sandbox` exists with a modified `src/app.ts`
- **THEN** the plan says the sandbox is kept, the file is unchanged after setup, and the screen shows the `rm -rf` command for a fresh start without running it

### Requirement: Gate 00 checks
Gate 00 SHALL check, with French messages: the sandbox exists with the template's files, it is a
git repo with at least one commit, `node_modules` is present, `npm test` passes, the prefix is
valid, the sandbox settings pin Opus, and skill-creator is installed for the participant.

#### Scenario: All good
- **WHEN** setup completed on a machine with skill-creator installed
- **THEN** gate 00 returns PASS

#### Scenario: Failing test suite
- **WHEN** a sandbox test fails
- **THEN** gate 00 fails its test check with a message naming `npm test`

### Requirement: skill-creator required
A missing skill-creator SHALL fail gate 00. The result screen SHALL show the install command to
run and offer to re-check, without redoing the copy.

#### Scenario: skill-creator missing
- **WHEN** neither the plugin list nor the user skills folder contains skill-creator
- **THEN** the skill-creator check fails, the screen shows the install command, and the menu offers « J'ai installé, revérifie »

### Requirement: Setup recorded as step 0
A passed gate 00 SHALL record step 0 as passed with the ⚪ belt and no stars. It SHALL NOT count
as the journey's first passed gate, and it SHALL NOT appear in the « étape N/M » count.

#### Scenario: Premier sang after setup
- **WHEN** setup passes and then step 1 passes
- **THEN** 🩸 « Premier sang » is awarded on the step 1 result screen, not after setup

### Requirement: Big picture before step 1
After gate 00 passes, the dojo SHALL show the big-picture screen (pipeline, two terminals, the
per-step loop), then the how-it-works screen, each with a menu to continue, and then the step 1
brief.

#### Scenario: Setup passed
- **WHEN** gate 00 passes
- **THEN** the participant sees the setup checks, then the big picture, then how it works, then the step 1 brief

### Requirement: Resume during setup
The progress file SHALL record which setup screen the participant is on. `/dojo` SHALL resume on
that screen, including a failed gate 00 result with its retry menu.

#### Scenario: Restart after a failed setup
- **WHEN** gate 00 failed on `npm test` and the participant restarts claude and types `/dojo`
- **THEN** the same gate 00 result is shown with « Revérifie » in the menu

### Requirement: Root README
The repository root SHALL have a short French README: prerequisites (Node ≥ 20, git, Claude Code
Teams, Opus, skill-creator), and how to start (`cd dojo && npm ci && claude`, then `/dojo`). The
root SHALL hold nothing Claude-related.

#### Scenario: First read
- **WHEN** a participant opens the cloned repo
- **THEN** the README tells them the three commands and `/dojo`, and nothing else is needed to reach the welcome screen

### Requirement: Missing dojo dependencies flagged
When `dojo/node_modules` is missing, the dojo session start SHALL tell the participant to run
`npm ci` in `dojo/` before typing `/dojo`.

#### Scenario: Forgot npm ci
- **WHEN** `claude` starts in `dojo/` without `node_modules`
- **THEN** the session context says to run `npm ci` first
