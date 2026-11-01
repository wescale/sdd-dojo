# Spec Delta

## MODIFIED Requirements

### Requirement: Welcome when no journey exists
When a dojo session starts and no progress file exists, the band SHALL show a welcome panel in
French (what the participant builds, the Opus requirement) with a button that starts the setup.
The banner and the long welcome text are presented live by the facilitator, not in the band.

#### Scenario: Fresh clone
- **WHEN** a participant starts `claude` in `dojo/` for the first time
- **THEN** the band shows the welcome panel with 🚀 On commence, and no file is created

### Requirement: Prefix choice
Before any file operation, the participant SHALL choose a factory prefix. The prefix panel SHALL
offer the initials derived from the git user name as a button, and an input field for any other
prefix. A prefix SHALL be 2 to 6 lowercase letters or digits, start with a letter, and not be
`ref`.

#### Scenario: Suggested initials
- **WHEN** `git config user.name` is « Dmytro Podyachiy »
- **THEN** the prefix panel offers a `dp` button and an input field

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

### Requirement: skill-creator required
A missing skill-creator SHALL fail gate 00. The result panel SHALL show the install command to
run and offer to re-check, without redoing the copy.

#### Scenario: skill-creator missing
- **WHEN** neither the plugin list nor the user skills folder contains skill-creator
- **THEN** the skill-creator check fails, the panel shows the install command, and a button offers « J'ai installé, revérifie »

### Requirement: Big picture before step 1
After gate 00 passes, the band SHALL show the big-picture panel (pipeline, two terminals, the
per-step loop, in short), then the how-it-works panel, each with a button to continue, and then
the step 1 brief. The full versions are presented live by the facilitator.

#### Scenario: Setup passed
- **WHEN** gate 00 passes
- **THEN** the participant sees the setup checks, then the big picture, then how it works, then the step 1 brief, all in the band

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

## ADDED Requirements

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
