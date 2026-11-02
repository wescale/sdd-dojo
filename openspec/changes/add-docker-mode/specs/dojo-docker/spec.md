# Spec Delta

## Purpose

The optional Docker mode of the SDD Dojo: a pinned, isolated container in which a participant plays
the same dojo as in host mode, with only their sandbox shared with the host (design §2, §4, §13).

## ADDED Requirements

### Requirement: Docker mode is optional
Host mode SHALL stay the default and SHALL behave as without this capability. Docker mode SHALL
need only Docker and a Claude Code Teams account on the host: no Node, no Claude Code, no
skill-creator install, and no shell script to run.

#### Scenario: Host mode unchanged
- **WHEN** a participant runs `cd dojo && npm ci && claude` in a clone that contains the Docker files
- **THEN** the dojo, its panels and its gates behave as they did before this change

#### Scenario: Docker only
- **WHEN** a participant with Docker and no Node runs the README's Docker commands
- **THEN** terminal 1 reaches the login, then the welcome panel

### Requirement: Pinned image
The image SHALL hold the dojo with its dependencies, Node, git, Python 3, skill-creator, and the
Claude Code version named in the README, with automatic updates off. It SHALL NOT hold the
repository's authoring tooling (root `.claude/`, `openspec/`, `feedback/`) nor any sandbox.

#### Scenario: Version inside
- **WHEN** `claude --version` runs in the container
- **THEN** it prints the README's version, and it is still that version on the next day

#### Scenario: No authoring tooling
- **WHEN** the image's `/workspace` is listed
- **THEN** it holds `dojo/` and no `openspec/`, `feedback/` or `.claude/` at its root

### Requirement: Nothing personal in the image
The image SHALL be fit for public sharing: it SHALL hold no credential, token, login state,
personal setting, `.env` content, host path or participant data. The login, the progress and the
sandbox SHALL only ever live in volumes and the bind mount, created on the participant's machine.

#### Scenario: Image built after a play-through
- **WHEN** the image is built from a clone where the author has played in Docker mode and has a `.env`
- **THEN** the image's config folder holds no `.credentials.json`, no `.env` value appears in its layers or history, and it holds no `sandbox-docker/` nor `.dojo/` content

#### Scenario: Pulled by someone else
- **WHEN** another person pulls the published image and opens terminal 1
- **THEN** they are asked to log in with their own account and the band shows the welcome panel

### Requirement: One container, two sessions
The compose file SHALL start one long-running service. Terminal 1 SHALL be a `claude` session in
`dojo/` and terminal 2 a `claude` session in the sandbox, both opened with `docker compose exec`
in the same container and sharing one Claude config folder.

#### Scenario: Two terminals
- **WHEN** the participant opens terminal 1 and terminal 2 with the README's commands
- **THEN** terminal 1 shows the band, terminal 2 runs in `/workspace/sandbox`, and both use the same login

### Requirement: Only the sandbox on the host
The host SHALL see only the sandbox, in the clone's `sandbox-docker/` folder (git-ignored), with
the participant's skills, plan, code and git history. The dojo's progress and the Claude config
SHALL live in named volumes that survive `docker compose down` and are removed by `down -v`.

#### Scenario: Code visible
- **WHEN** the participant's skill writes `src/routes.ts` in terminal 2
- **THEN** `sandbox-docker/src/routes.ts` holds the same content on the host

#### Scenario: Both modes in one clone
- **WHEN** a clone has a host-mode `sandbox/` and the participant plays in Docker mode
- **THEN** `sandbox/` is never read nor written by the container

#### Scenario: Restart keeps the journey
- **WHEN** the participant runs `docker compose down` then `up -d` and reopens terminal 1
- **THEN** the band shows the screen they left, and no new login is asked

### Requirement: Login in the container
The first session SHALL ask the participant to log in with their Claude account, without a browser
in the container, and the login SHALL be kept in the config volume. Onboarding and folder trust
SHALL already be accepted. The host's Claude config SHALL never be mounted.

#### Scenario: First launch
- **WHEN** the participant opens terminal 1 on a fresh config volume
- **THEN** Claude Code shows a login URL to open on the host and a field for the code, and no theme or trust question

### Requirement: Clean user config
A session in the container SHALL load no user skill, user `CLAUDE.md`, user MCP server or user
plugin other than skill-creator.

#### Scenario: Participant's skills absent
- **WHEN** the participant has user skills on the host and starts terminal 2 in the container
- **THEN** none of them is listed in the session

### Requirement: Guard works in the container
The sandbox guard SHALL work in the container as on the host: the Bash sandbox SHALL be available,
so a shell command in terminal 2 cannot read `dojo/`.

#### Scenario: cat blocked
- **WHEN** setup has passed and Claude runs `cat ../dojo/steps/01-plan.md` in terminal 2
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

### Requirement: Docker commands in the band
In Docker mode, the band SHALL show the Docker command wherever host mode shows a command that
opens terminal 1 or terminal 2, and the reset command wherever host mode shows `rm -rf` for a fresh
start. Every band line SHALL still fit the band's width. Host mode SHALL show the same text as before.

#### Scenario: Step 1 brief in Docker mode
- **WHEN** the step 1 brief is shown in Docker mode
- **THEN** it gives `docker compose exec -w /workspace/sandbox dojo claude` instead of `cd sandbox && claude`

#### Scenario: Unmapped command
- **WHEN** a step file holds a host terminal command that has no Docker form
- **THEN** the dojo's test suite fails and names the file

### Requirement: Image pulled or built
`docker compose up -d` SHALL use the published image when it exists and SHALL build it from the
clone otherwise, with the same result.

#### Scenario: No published image
- **WHEN** no image is published and the participant runs `docker compose up -d`
- **THEN** the image is built from the clone and the service starts
