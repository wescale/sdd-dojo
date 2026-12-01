# dojo-docker Specification

## Purpose
The Docker mode of the SDD Dojo, supported at the same level as host mode: a pinned, isolated
container in which a participant plays the same dojo as in host mode, with only their sandbox
shared with the host.

## Requirements

### Requirement: Docker mode is a supported mode
Docker mode SHALL be a supported way to play, at the same level as host mode, with no
experimental or at-your-own-risk wording. It SHALL need only Docker and a Claude plan that gives
Claude Code with Opus, the same plans as host mode: no Node, no Claude Code, no skill-creator
install, and no shell script to run.

#### Scenario: Docker only
- **WHEN** a participant with Docker and no Node runs the README's Docker commands
- **THEN** terminal 1 reaches the login, then the welcome panel

#### Scenario: No experimental wording
- **WHEN** a participant reads the README or any dojo panel
- **THEN** nothing calls Docker mode experimental or at their own risk

#### Scenario: Same plans as host mode
- **WHEN** a participant compares the prerequisites of the two modes
- **THEN** both accept the same Claude plans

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

### Requirement: Pinned image
The image SHALL hold the dojo with its dependencies, Node, git, Python 3, skill-creator, and the
Claude Code version named in the README, with automatic updates off. It SHALL NOT hold the
repository's authoring tooling (root `.claude/`, `openspec/`) nor any sandbox content.

#### Scenario: Version inside
- **WHEN** `claude --version` runs in the container
- **THEN** it prints the README's version, and it is still that version on the next day

#### Scenario: No authoring tooling
- **WHEN** the image's `/workspace` is listed
- **THEN** it holds `dojo/` and an empty `sandbox/`, and no `openspec/` or `.claude/` at its root

### Requirement: Nothing personal in the image
The image SHALL be fit for public sharing: it SHALL hold no credential, token, login state,
machine or user id, personal setting, `.env` content, host path or participant data. The login,
the progress and the sandbox SHALL only ever live in volumes and the bind mount, created on the
participant's machine.

#### Scenario: Image built after a play-through
- **WHEN** the image is built from a clone where the author has played in Docker mode and has a `.env`
- **THEN** the image's config folder holds no `.credentials.json` and its `.claude.json` no `machineID` nor `userID`, no `.env` value appears in its layers or history, and it holds no sandbox nor `.dojo/` content

#### Scenario: Pulled by someone else
- **WHEN** another person pulls the published image and opens terminal 1
- **THEN** they are asked to log in with their own account and the band shows the welcome panel

### Requirement: One container, two sessions
The compose file SHALL start one long-running service. Terminal 1 SHALL be a shell in the
container where the participant runs `claude` in `dojo/`, and terminal 2 a shell where they run
`claude` in the sandbox, both opened with `docker compose exec` in the same container and sharing
one Claude config folder.

#### Scenario: Two terminals
- **WHEN** the participant opens terminal 1 and terminal 2 with the README's commands
- **THEN** terminal 1 shows the band, terminal 2 runs in `/workspace/sandbox`, and both use the same login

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

### Requirement: Only the sandbox on the host
The container SHALL see only the clone's `sandbox/` folder from the host, mounted on
`/workspace/sandbox`, with the participant's skills, plan, code and git history. The dojo's
progress and the Claude config SHALL live in named volumes that survive `docker compose down` and
are removed by `down -v`.

#### Scenario: Code visible
- **WHEN** the participant's skill writes `src/routes.ts` in terminal 2
- **THEN** `sandbox/src/routes.ts` holds the same content on the host

#### Scenario: Restart keeps the journey
- **WHEN** the participant runs `docker compose down` then `up -d` and reopens terminal 1
- **THEN** the band shows the screen they left, and no new login is asked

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

### Requirement: Login in the container
The first session SHALL ask the participant to log in with their Claude account, without a browser
in the container, and the login SHALL be kept in the config volume. Onboarding and folder trust
SHALL already be accepted. The host's Claude config SHALL never be mounted.

#### Scenario: First launch
- **WHEN** the participant opens terminal 1 on a fresh config volume
- **THEN** Claude Code shows a login URL to open on the host and a field for the code, and no theme or trust question

### Requirement: Clean user config
A session in the container SHALL load nothing from the host's Claude config: no user skill, user
`CLAUDE.md`, user MCP server or user plugin. The only plugin in the image SHALL be skill-creator.
What the Claude account brings with the login (plugins distributed by the participant's
organization, Anthropic's skills) SHALL load as it does in host mode.

#### Scenario: Participant's skills absent
- **WHEN** the participant has user skills on the host and starts terminal 2 in the container
- **THEN** none of them is listed in the session

#### Scenario: Organization plugins follow the account
- **WHEN** the participant's organization distributes a plugin and they log in in the container
- **THEN** the plugin is synced into the config volume and listed in both sessions, as in host mode, and the image itself holds only skill-creator

### Requirement: Guard works in the container
The sandbox guard SHALL work in the container as on the host: Claude Code's Bash sandbox SHALL
start, so shell commands in terminal 2 run sandboxed and cannot read `dojo/`.

#### Scenario: Commands sandboxed
- **WHEN** setup has passed and Claude runs `ls backlog` in terminal 2
- **THEN** it runs inside the sandbox, with no « unsandboxed » permission question

#### Scenario: cat blocked
- **WHEN** setup has passed and `cat ../dojo/steps/01-plan.md` runs in terminal 2's Bash sandbox
- **THEN** the command fails with a read error

#### Scenario: Gate 00 guard check
- **WHEN** setup runs in the container
- **THEN** gate 00's `guard` check passes as it does on the host

### Requirement: Prefix from the participant's name
When `.env` sets `DOJO_NAME`, the container's git user name SHALL be that name, so the prefix
panel offers its initials. Without it, the prefix panel SHALL offer the input field only.

#### Scenario: Name set
- **WHEN** `.env` holds `DOJO_NAME=Dmytro Podyachiy`
- **THEN** the prefix panel offers a `dp` button

### Requirement: Image pulled or built
`docker compose up -d` SHALL use the published image when it exists and SHALL build it from the
clone otherwise, with the same result.

#### Scenario: No published image
- **WHEN** no image is published and the participant runs `docker compose up -d`
- **THEN** the image is built from the clone and the service starts
