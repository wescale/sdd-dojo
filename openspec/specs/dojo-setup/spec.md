# dojo-setup Specification

## Purpose

Step 0 of the SDD Dojo: takes a participant from a fresh clone and `/dojo` to a working sandbox,
a chosen prefix and the first step's brief, showing every file operation before running it
(design §5.1–5.3).

## Requirements

### Requirement: Welcome when no journey exists
When a dojo session starts and no progress file exists, the band SHALL show a welcome panel in
French (what the participant builds, the Opus requirement) with a button that starts the setup.
The banner and the long welcome text are presented live by the facilitator, not in the band.

#### Scenario: Fresh clone
- **WHEN** a participant starts `claude` in `dojo/` for the first time
- **THEN** the band shows the welcome panel with 🚀 On commence, and no file is created

### Requirement: Prefix choice
Before any file operation, the participant SHALL choose a factory prefix. The prefix panel SHALL
offer the initials derived from the git user name as a button when there is a git user name, and
always an input field with a « ✅ Valider » button for any other prefix. A prefix SHALL be 2 to 6
lowercase letters or digits, start with a letter, and not be `ref`.

#### Scenario: Suggested initials
- **WHEN** `git config user.name` is « Dmytro Podyachiy »
- **THEN** the prefix panel offers a `dp` button, an input field and « ✅ Valider »

#### Scenario: No git user name
- **WHEN** `git config user.name` is empty
- **THEN** the prefix panel offers an input field, « ✅ Valider » and ↩️ Retour, and no initials
  button

#### Scenario: Invalid prefix typed
- **WHEN** the participant types `DP-1` in the input field
- **THEN** the band explains the rule in one line on the same panel, and nothing is created

### Requirement: Show the setup before running it
After the prefix is chosen, the band SHALL show the tree the setup will create and the exact
commands it will run, and SHALL run nothing until the participant confirms. The participant
SHALL be able to go back and change the prefix.

#### Scenario: Plan then confirm
- **WHEN** the prefix `dp` is chosen
- **THEN** the panel lists the `sandbox/` tree and the commands (copy without `node_modules`, `npm ci`, `git init` and the initial commit, `npm test`), with the buttons ✅ Vas-y and ✏️ Changer de préfixe

#### Scenario: Changed mind
- **WHEN** the participant presses ✏️ Changer de préfixe on that panel
- **THEN** no file is created and the prefix panel is shown again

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
A missing skill-creator SHALL fail gate 00. The result panel SHALL show the install command to
run and offer to re-check, without redoing the copy.

#### Scenario: skill-creator missing
- **WHEN** neither the plugin list nor the user skills folder contains skill-creator
- **THEN** the skill-creator check fails, the panel shows the install command, and a button offers « J'ai installé, revérifie »

### Requirement: Setup recorded as step 0
A passed gate 00 SHALL record step 0 as passed with the ⚪ belt and no stars. It SHALL NOT count
as the journey's first passed gate, and it SHALL NOT appear in the « étape N/M » count.

#### Scenario: Premier sang after setup
- **WHEN** setup passes and then step 1 passes
- **THEN** 🩸 « Premier sang » is awarded on the step 1 result screen, not after setup

### Requirement: Big picture before step 1
After gate 00 passes, the band SHALL show the big-picture panel (pipeline, two terminals, the
per-step loop, in short), then the app-and-tickets panel, then the how-it-works panel, each with
a button to continue, and then the step 1 brief. The full versions are presented live by the
facilitator.

#### Scenario: Setup passed
- **WHEN** gate 00 passes
- **THEN** the participant sees the setup checks, then the big picture, then the app and the tickets, then how it works, then the step 1 brief, all in the band

#### Scenario: Restart on the app-and-tickets panel
- **WHEN** the participant is on the app-and-tickets panel and restarts claude in `dojo/`
- **THEN** the band shows the app-and-tickets panel again, with ➡️ Suite

### Requirement: Resume during setup
The progress file SHALL record which setup screen the participant is on. A new dojo session, or
`/dojo`, SHALL show that screen in the band, including a failed gate 00 result with its retry
button.

#### Scenario: Restart after a failed setup
- **WHEN** gate 00 failed on `npm test` and the participant restarts claude in `dojo/`
- **THEN** the band shows the same gate 00 result with « Revérifie »

### Requirement: Root README
The repository root SHALL have a short French README: prerequisites (Node ≥ 20, git, Claude Code
Teams with a CLI version that supports mods, Opus, skill-creator, a terminal: the desktop app is
not supported), and how to start (`cd dojo && npm ci && claude`). The root SHALL hold nothing
Claude-related.

#### Scenario: First read
- **WHEN** a participant opens the cloned repo
- **THEN** the README tells them the three commands and the minimum Claude Code version, and nothing else is needed to reach the welcome panel

### Requirement: Missing dojo dependencies flagged
When `dojo/node_modules` is missing, the dojo session start SHALL tell the participant to run
`npm ci` in `dojo/`, and the band SHALL say the same instead of a panel.

#### Scenario: Forgot npm ci
- **WHEN** `claude` starts in `dojo/` without `node_modules`
- **THEN** the session context and the band both say to run `npm ci` in `dojo/` first

### Requirement: Sandbox guarded from the dojo
The setup SHALL keep the sandbox session from reading `dojo/`: the template's settings block reads
outside the working folder, its `CLAUDE.md` says to work only in the sandbox, and the setup writes a
local settings file (excluded from git) that denies Read and Edit on `dojo/` and turns on the Bash
sandbox with `dojo/` in its read deny list. Gate 00 SHALL fail its `guard` check when this is
missing. The setup plan shown to the participant SHALL not list this step.

#### Scenario: Guard missing
- **WHEN** the sandbox's local settings file is deleted and gate 00 runs
- **THEN** only the `guard` check fails

### Requirement: Start over
`npm run reset` SHALL list what it would delete, and `npm run reset -- --yes` SHALL delete the
journey's sandbox (only a dojo sandbox outside `dojo/`) and `.dojo/`, then write the welcome panel.

#### Scenario: Reset after a play-through
- **WHEN** the participant runs `npm run reset -- --yes`
- **THEN** the sandbox and `.dojo/` are gone and the band shows the welcome screen

### Requirement: Factory kept out of the app's history
The sandbox template SHALL make git ignore `.claude/skills/` and `.claude/agents/`, so the
participant's factory is never committed with the app, and resetting the app's files never
removes a skill or an agent.

#### Scenario: Skill after setup
- **WHEN** the participant creates `.claude/skills/dp-plan/SKILL.md` in a fresh sandbox
- **THEN** `git status --short` does not list it, and `git clean -fd` leaves it in place

### Requirement: App and tickets panel
The app-and-tickets panel SHALL open with a line saying the app need not be understood in
detail and the panel can be skipped, then describe the Catalog app in at most two lines, then
give one line per ticket T1 and T2 with its subject and the step that uses it. Its only
button SHALL be ➡️ Suite. Its text SHALL come from the setup step file, every line
at most 70 columns.

#### Scenario: Panel content
- **WHEN** the participant presses ➡️ Suite on the big-picture panel
- **THEN** the band shows the skip line first, the Catalog lines, then one line each for T1 and T2, with no T3 line and no « boss », and the button ➡️ Suite

#### Scenario: Skipped at once
- **WHEN** the participant presses ➡️ Suite on the app-and-tickets panel without reading it
- **THEN** the band shows the how-it-works panel, and nothing else changes in the journey

#### Scenario: Missing band text
- **WHEN** `steps/00-setup.md` has no `### L'app et les tickets` under `## Bandeau`
- **THEN** the tool's format check names the file and the missing subsection

### Requirement: No planted trap revealed before its step
The app-and-tickets panel SHALL NOT name `scripts/release-notes.ts`, the release notes, any
consumer of `GET /services`, or a risk or difficulty of any ticket. Ticket lines SHALL give only
the ticket's subject, so that step 5 can still reveal T2's missed consumer (design §6, §7).

#### Scenario: T2 line
- **WHEN** the participant reads T2's line on the app-and-tickets panel
- **THEN** it gives the subject of the ticket (the format of `GET /services`) and contains neither `release`, `script` nor `risque`

### Requirement: Session reading disclosed at welcome
The welcome of step 0, in the band and in the long text, SHALL say in French, in at most 70
columns per line, that the judge reads what the participant types in the Claude Code sessions
of the sandbox to award the stars. There is no opt-out.

#### Scenario: Fresh clone
- **WHEN** the band shows the welcome panel
- **THEN** it holds the line about the judge reading the sandbox sessions
