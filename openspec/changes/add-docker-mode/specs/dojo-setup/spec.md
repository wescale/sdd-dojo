# Spec Delta

## MODIFIED Requirements

### Requirement: Existing sandbox kept
The setup SHALL never delete or overwrite an existing `../sandbox`. If one exists, the plan SHALL
say so, skip the copy, run only the missing steps (dependencies, git repo), and show the command
the participant can run to delete it for a fresh start. An empty sandbox folder (a Docker mount
point before setup) SHALL count as missing: the plan copies the template into it.

#### Scenario: Sandbox already there
- **WHEN** `../sandbox` exists with a modified `src/app.ts`
- **THEN** the plan says the sandbox is kept, the file is unchanged after setup, and the screen shows the `rm -rf` command for a fresh start without running it

#### Scenario: Empty sandbox folder
- **WHEN** `../sandbox` exists and is empty
- **THEN** the plan is the one for a new sandbox, and after setup the folder holds the template with one commit

### Requirement: Root README
The repository root SHALL have a short French README describing two modes for the participant to
choose from. Host mode: prerequisites (Node ≥ 20, git, Claude Code Teams with a CLI version that
supports mods, Opus, skill-creator, a terminal: the desktop app is not supported) and how to start
(`cd dojo && npm ci && claude`). Docker mode: prerequisites (Docker, a Claude Teams account, a
terminal), what the container shares with the host, how to start, open both terminals and start
over. The root SHALL hold nothing Claude-related.

#### Scenario: First read
- **WHEN** a participant opens the cloned repo
- **THEN** the README tells them the three commands and the minimum Claude Code version, and nothing else is needed to reach the welcome panel

#### Scenario: Docker mode chosen
- **WHEN** a participant reads the README's Docker section
- **THEN** it gives the commands to start the container and open terminals 1 and 2, says that only `sandbox-docker/` is shared, and gives the fresh-start command

### Requirement: Start over
`npm run reset` SHALL list what it would delete, and `npm run reset -- --yes` SHALL delete the
journey's sandbox (only a dojo sandbox outside `dojo/`) and `.dojo/`, then write the welcome panel.
When the sandbox folder or `.dojo/` itself cannot be removed (a mount point), reset SHALL empty it
instead.

#### Scenario: Reset after a play-through
- **WHEN** the participant runs `npm run reset -- --yes`
- **THEN** the sandbox and `.dojo/` are gone and the band shows the welcome screen

#### Scenario: Reset on a mounted sandbox
- **WHEN** the sandbox is a mount point and the participant runs `npm run reset -- --yes`
- **THEN** the sandbox folder and `.dojo/` are empty, the band shows the welcome screen, and the next setup copies the template into the sandbox
