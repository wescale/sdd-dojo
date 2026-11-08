# Spec Delta

## MODIFIED Requirements

### Requirement: Root README
The repository root SHALL have a short French README describing two modes for the participant to
choose from. Host mode, the default: prerequisites (Node ≥ 20, git, Claude Code Teams with a CLI
version that supports mods, Opus, skill-creator, a terminal: the desktop app is not supported) and
how to start (`cd dojo && npm ci && claude`). Docker mode, marked experimental and at the
participant's own risk: prerequisites (Docker, a Claude Teams account, a terminal; on a Linux
engine, a host user with uid 1000), what the container shares with the host and why it relaxes
seccomp and system paths, how to start, the Docker form of the commands the band shows, and how to
start over. The root SHALL hold nothing Claude-related.

#### Scenario: First read
- **WHEN** a participant opens the cloned repo
- **THEN** the README tells them the three commands and the minimum Claude Code version, and nothing else is needed to reach the welcome panel

#### Scenario: Docker mode chosen
- **WHEN** a participant reads the README's Docker section
- **THEN** it says the mode is experimental, gives the commands to start the container and open terminals 1 and 2, the Docker form of `cd sandbox && claude`, says that only `sandbox/` is shared, and gives the fresh-start command
