# Spec Delta

## MODIFIED Requirements

### Requirement: Big picture before step 1
After gate 00 passes, the band SHALL show the big-picture panel (pipeline, two terminals, the
per-step loop, in short), then the app-and-tickets panel, then the how-it-works panel, each with
a button to continue, and then the step 1 brief. The full versions are presented live by the
facilitator. In Docker mode, the two-terminals part SHALL say that each terminal is a shell opened
in the container with the README's command.

#### Scenario: Setup passed
- **WHEN** gate 00 passes
- **THEN** the participant sees the setup checks, then the big picture, then the app and the tickets, then how it works, then the step 1 brief, all in the band

#### Scenario: Restart on the app-and-tickets panel
- **WHEN** the participant is on the app-and-tickets panel and restarts claude in `dojo/`
- **THEN** the band shows the app-and-tickets panel again, with ➡️ Suite

#### Scenario: Big picture in Docker mode
- **WHEN** gate 00 passes in Docker mode
- **THEN** the big-picture panel gives the command that opens a shell in the container, then `cd dojo && claude` and `cd sandbox && claude` as in host mode

### Requirement: Root README
The repository root SHALL have a short French README describing two modes at the same level, the
participant choosing one. Host mode: prerequisites (Node ≥ 20, git, Claude Code Teams with a CLI
version that supports mods, Opus, skill-creator, a terminal, not the desktop app) and how to start
(`cd dojo && npm ci && claude`). Docker mode: prerequisites and how to start, with no experimental
or at-your-own-risk wording. The root SHALL hold nothing Claude-related.

#### Scenario: First read
- **WHEN** a participant opens the cloned repo
- **THEN** the README tells them the three commands and the minimum Claude Code version, and nothing else is needed to reach the welcome panel

#### Scenario: Docker mode chosen
- **WHEN** a participant reads the README's Docker section
- **THEN** it gives its prerequisites (Docker, a Claude Teams account, a terminal, with no uid condition), says that only `sandbox/` is shared and why seccomp and system paths are relaxed, gives the commands to start the container and to open a shell in it for terminals 1 and 2, says that the band's commands then work as written, and gives the fresh-start command

#### Scenario: No correspondence table
- **WHEN** a participant reads the README's Docker section
- **THEN** it holds no table translating the band's commands into Docker commands
