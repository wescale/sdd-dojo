# Spec Delta

## ADDED Requirements

### Requirement: Docker mode is a supported mode
Docker mode SHALL be a supported way to play, at the same level as host mode, with no
experimental or at-your-own-risk wording. It SHALL need only Docker and a Claude Code Teams
account on the host: no Node, no Claude Code, no skill-creator install, and no shell script
to run.

#### Scenario: Docker only
- **WHEN** a participant with Docker and no Node runs the README's Docker commands
- **THEN** terminal 1 reaches the login, then the welcome panel

#### Scenario: No experimental wording
- **WHEN** a participant reads the README or any dojo panel
- **THEN** nothing calls Docker mode experimental or at their own risk

### Requirement: Band adapted to the mode
The container SHALL tell the dojo it runs in Docker mode. In that mode, wherever the band tells the
participant to open a terminal, it SHALL give the README's command that opens a shell in the
container, and it SHALL NOT give advice that only applies to the host (updating Claude Code,
running `npm ci` in `dojo/`). Every other text SHALL be the same in both modes.

#### Scenario: Step 1 in Docker mode
- **WHEN** the step 1 brief is shown in Docker mode
- **THEN** its first action gives the command that opens a shell in the container, then `cd sandbox && claude`

#### Scenario: Step 1 in host mode
- **WHEN** the step 1 brief is shown in host mode
- **THEN** it reads exactly as before this change

#### Scenario: Other steps
- **WHEN** a step 2 to 5 brief is shown in Docker mode
- **THEN** it is identical to the host-mode brief, `/exit` then `claude` included

### Requirement: Shells in the container
Each terminal SHALL be a shell opened in the running container with one `docker compose exec`
command, starting in `/workspace`, so that the commands the band gives (`cd dojo && claude`,
`cd sandbox && claude`, `/exit` then `claude`, `npm run reset -- --yes` from `dojo/`) work as
written. Quitting `claude` SHALL leave the participant in that shell.

#### Scenario: Fresh session in terminal 2
- **WHEN** the participant types `/exit` in terminal 2, then `claude`
- **THEN** a new `claude` session starts in `/workspace/sandbox`, without leaving the container

#### Scenario: Reset from the shell
- **WHEN** the participant quits `claude` in both terminals and runs `npm run reset -- --yes` in `dojo/` of a container shell
- **THEN** the sandbox and the progress are emptied as in host mode

### Requirement: Any Linux user can write the sandbox
On a native Linux Docker engine, the container's user SHALL take the uid and gid of the owner of
the clone's `sandbox/` folder before any terminal opens, so the participant's skills, code and
git history are written with their own ownership, whatever their uid. On Docker Desktop, the mode
SHALL work as before.

#### Scenario: Linux user with uid 1001
- **WHEN** a Linux host user with uid 1001 clones the repo, runs `docker compose up -d`, and setup runs in terminal 1
- **THEN** setup passes and the files created in `sandbox/` belong to uid 1001 on the host

#### Scenario: Restart keeps working
- **WHEN** that user runs `docker compose down` then `up -d`
- **THEN** the login and the progress are still readable and writable, and no new login is asked

## MODIFIED Requirements

### Requirement: One container, two sessions
The compose file SHALL start one long-running service. Terminal 1 SHALL be a shell in the
container where the participant runs `claude` in `dojo/`, and terminal 2 a shell where they run
`claude` in the sandbox, both opened with `docker compose exec` in the same container and sharing
one Claude config folder.

#### Scenario: Two terminals
- **WHEN** the participant opens terminal 1 and terminal 2 with the README's commands
- **THEN** terminal 1 shows the band, terminal 2 runs in `/workspace/sandbox`, and both use the same login

## REMOVED Requirements

### Requirement: Docker mode is optional and experimental
**Reason**: Docker mode becomes a supported mode for public sharing.
**Migration**: See « Docker mode is a supported mode »; the README presents both modes as equals.

### Requirement: The dojo is not changed
**Reason**: In Docker mode, the band must say how to open a terminal in the container instead of
relying on a correspondence table in the README.
**Migration**: See « Band adapted to the mode »; host mode screens stay as they were.
