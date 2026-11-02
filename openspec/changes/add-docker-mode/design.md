# Design

## Context

See proposal.md for the motivation. Constraints from the current dojo that shape the container:

- Both sessions must share one Claude config folder: gate 00 looks for skill-creator in
  `$CLAUDE_CONFIG_DIR/plugins/installed_plugins.json` (`dojo/gates/00.ts`), and the session
  extract reads the sandbox transcripts in `$CLAUDE_CONFIG_DIR/projects/` (`dojo/tools/sessions.ts`).
- The sandbox path is `../sandbox`, relative to `dojo/`, and the setup treats any existing folder
  as « sandbox kept » (`dojo/tools/setup.ts`, `existsSync`). `reset` removes the folder itself
  (`dojo/tools/dojo.ts`, `rmSync`).
- The sandbox guard turns on Claude Code's Bash sandbox (`guardSettings` in `dojo/tools/setup.ts`),
  which on Linux needs bubblewrap. Tested on Docker Desktop 29.9 (2026-11-02): bwrap fails in a
  default container (`Creating new namespace failed: Operation not permitted`) and works with
  `--security-opt seccomp=unconfined`, as a non-root user.
- skill-creator's scripts call `python` (`quick_validate.py`, `package_skill.py`, …).
- Band texts give the terminal 2 command literally (`cd sandbox && claude`) in
  `dojo/steps/00-setup.md`, `01-plan.md` and `02-implement.md`, including inside a fixed-width
  box drawing.

## Goals / Non-Goals

**Goals:**
- Same dojo behaviour in both modes: same gates, same panels (except the terminal commands),
  same sandbox guard.
- A participant who only has Docker and a Teams account reaches the welcome panel with the
  README's commands, and no shell script to trust.

**Non-Goals:**
- Docker runtimes other than Docker Desktop (OrbStack, Colima, Podman): best effort, untested.
- A network firewall in the container, VS Code dev containers, tmux.
- CI publishing of the image.
- Automatic, repeated evals in the container. A pass of the dojo's evals in the container stays
  possible on explicit request (`docker compose exec dojo npm run evals …`, with the container
  logged in), as today on the host.

## Decisions

### One container, two `exec` sessions

```
 HOST (clone)                        CONTAINER "dojo" (long-running)
 +---------------------+             +---------------------------------------+
 | README.md           |   build or  | /workspace/dojo/       (in the image) |
 | compose.yml         |   pull      |   node_modules/        (npm ci, build)|
 | docker/Dockerfile   | ----------> |   .dojo/    <-- volume dojo-progress  |
 | dojo/ ...           |             |                                       |
 | sandbox/  (host     |             | /workspace/sandbox/  <--+             |
 |   mode, untouched)  |             |                         |             |
 | sandbox-docker/ <------- bind mount ----------------------+              |
 +---------------------+             | /home/node/.claude/ <-- volume        |
                                     |   claude-home (CLAUDE_CONFIG_DIR)     |
  terminal 1: compose exec dojo claude          (cwd /workspace/dojo)       |
  terminal 2: compose exec -w /workspace/sandbox dojo claude                |
                                     +---------------------------------------+
```

The service runs `sleep infinity` as user `node`. `compose exec` allocates a TTY by default, so
the README gives plain commands. Alternatives: two services (dojo/ physically absent from the work
container, no bwrap needed) was rejected because both sessions need the same config folder and
gate 00's `guard` check would change; tmux in one `run -it` adds a tool to learn; wrapper `.sh`
scripts were rejected by the author (participants distrust scripts run on their machine).

Container paths mirror the repo (`/workspace/dojo`, `/workspace/sandbox`) so the band's
`../sandbox`, the guard's real path and the transcripts' folder name work unchanged.

### Only the sandbox on the host, under another name

The host sees `sandbox-docker/` only: it holds everything the participant needs (skills, plan,
code, git history). Its own name lets both modes coexist in one clone. The dojo lives in the image
(it cannot be edited by mistake and matches the tested version); its progress and the Claude
config are named volumes, so `docker compose down` keeps them and `down -v` is the fresh start.

Mounting onto `/workspace/sandbox` makes that folder exist before the setup and impossible to
delete, hence two dojo tweaks that are neutral in host mode:
- the setup treats an **empty** sandbox folder as missing and copies the template into it;
- `reset` empties a folder's contents when removing the folder fails because it is busy: the
  sandbox (bind mount) and `dojo/.dojo` (named volume).

Alternative: a configurable sandbox path (`DOJO_SANDBOX`) with the mount on a parent folder. It
gives `sandbox-docker/sandbox/` on the host and touches the progress file's `sandboxPath`: more
change for no gain.

### The guard keeps the Bash sandbox (seccomp unconfined)

The image installs `bubblewrap` and `socat`; the service sets `security_opt: [seccomp:unconfined]`.
The guard then works exactly as on the host and gate 00 is unchanged. Trade-off: the container's
syscall filter is off (larger kernel attack surface), but it stays unprivileged (no
`--privileged`, no `SYS_ADMIN`) and the host still only shares `sandbox-docker/`; on Docker
Desktop the kernel is a VM's. The author judges the risk measured, far below host mode where the
agent runs on the participant's own machine. Alternative kept for later (optional task): a custom
seccomp profile, Docker's default plus the namespace syscalls (`unshare`, `clone`, `setns`). Settings
`sandbox.failIfUnavailable` is not used: a missing bwrap is caught by the spike, not at runtime.

### Image contents

- Base `node:22-bookworm-slim`; `git`, `python3`, `bubblewrap`, `socat`, `ca-certificates`,
  `curl`; `LANG=C.UTF-8`.
- Claude Code pinned to the README's minimum version, installed with the native installer at that
  version (fallback: the npm package at the same version); `DISABLE_AUTOUPDATER=1`.
- `CLAUDE_CONFIG_DIR=/home/node/.claude`, so `.claude.json` (onboarding, trust) lives inside the
  config volume instead of the home folder.
- skill-creator installed at build time (`claude plugin install skill-creator@claude-plugins-official`)
  into the config folder; a seed `.claude.json` marks onboarding done and trusts
  `/workspace/dojo` and `/workspace/sandbox`. A named volume copies the image's folder content on
  first use, so a fresh volume starts with both.
- The dojo copied to `/workspace/dojo` with `npm ci` run at build time (Linux binaries, no host
  `node_modules`). `.dockerignore` keeps out `sandbox/`, `sandbox-docker/`, `**/node_modules`,
  `dojo/.dojo`, `dojo/evals/reports`, the root `.claude/`, `openspec/`, `feedback/`, `.git`.
- `DOJO_RUNTIME=docker`.

### Published image and local build in one compose file

The service declares `image: <registry>/sdd-dojo:<dojo release>` and `build:` (context `.`,
`docker/Dockerfile`). `docker compose up -d` pulls a published image, else builds from the clone.

The tag names the **dojo release**, a date (`2026.11.02`) written in `compose.yml`, not the CLI
version: the dojo is baked in, so a tag naming only the CLI would let a clone pull an image older
than its own dojo. A clone at a given commit therefore asks for the image built from that same
commit. The CLI version and the git commit go in image labels (`org.opencontainers.image.version`,
`.revision`). Publishing a release = bump the date in `compose.yml`, commit, build, push; a
published tag is never overwritten. Rejected: the short git commit as tag (`compose.yml` cannot
name the commit it is part of); `latest` alone (a clone could get a newer or older dojo).
Building costs minutes and many small downloads (apt, npm, CLI, plugin); pulling costs one
download and guarantees the tested image. Publishing is a manual `docker compose build &&
docker compose push` by the facilitator.

### The image is public

The image will be shared publicly (registry still to choose), so it holds only what any
participant may see: no credential, no personal config, no `.env`. The login is personal (one Teams
seat each) and is never baked in: it is made on the participant's machine and kept in their
config volume. `.env` is read by compose at run time only, never passed as a build argument, and
`.dockerignore` keeps it, `sandbox-docker/` and `dojo/.dojo` out of the build context. If the
skill-creator install needs a login at build time (spike 1.2), it moves to the first launch after
login instead of using a login during the build.

### Auth and identity

First `claude` in terminal 1 asks for `/login`: with no browser, the CLI prints the URL and the
participant pastes the code. Credentials go to `.credentials.json` in the config volume and serve
both sessions. Rejected: mounting the host's `~/.claude` (Keychain on macOS, and it brings back
the user skills this mode avoids); `CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token` (needs the
CLI on the host, token in a plain file) stays possible through `.env` for the facilitator.

`git config user.name` feeds the prefix suggestion. The entrypoint sets the global git user name
from `DOJO_NAME` when it is set; otherwise the prefix panel offers no initials and the input field
is used.

### Band commands in Docker mode

When `DOJO_RUNTIME=docker`, band texts replace the host commands with their Docker form at render
time, from one map in the dojo tools:

| Host text | Docker text |
|---|---|
| `cd sandbox && claude` | `docker compose exec -w /workspace/sandbox dojo claude` |
| `cd dojo && claude` | `docker compose exec dojo claude` |
| inside the two-terminal box | `voir README (Docker)` (fits the box width) |

The step files keep the host text; a test fails when a step file holds a host command with no
mapping. Host mode renders exactly as today. The setup screen's `rm -rf` fresh-start command
becomes `npm run reset -- --yes` in Docker mode (run in terminal 1's container shell).

## Risks / Trade-offs

- [The band misbehaves through `docker exec -it` (rendering, buttons)] → spike first; stop the
  change if it fails.
- [`$.ui.copy` fails in the container (no `pbcopy`/`xclip`, OSC 52 unknown)] → the band's
  « 📋 Prompt » view stays as fallback; the `dojo/.dojo/prompts/` file is not on the host in
  Docker mode, so the README says to use the view.
- [skill-creator install at build time needs auth or a TTY] → spike; fallback: the
  « J'ai installé, revérifie » path of gate 00 with the install typed in terminal 2.
- [Linux hosts: files in `sandbox-docker/` owned by uid 1000] → spike; if it bites, the compose
  file takes `user:` from `.env` (`DOJO_UID`/`DOJO_GID`).
- [`seccomp:unconfined` reads as weaker isolation] → README states what is shared (only
  `sandbox-docker/`) and why the setting is there (the dojo's guard).
- [Old config volume after an image upgrade keeps an older skill-creator] → `down -v` is the
  documented fresh start; acceptable for a 2-hour workshop.
- [Step files written on main after this change started (step 3 in progress) hold host commands
  with no Docker form] → at every rebase on main, map the new commands (task 2.4); the
  unmapped-command test catches any miss.
- [The dojo changes on main but the release date in `compose.yml` is not bumped, so a pull gets
  an image whose dojo differs from the clone] → publishing is the only time an image reaches the
  registry, and its checklist starts with the bump; images built locally always match the clone.
- [Docker's `ctrl-p ctrl-q` detach sequence] → Docker forwards Ctrl-P when the next key is not
  Ctrl-Q; checked in the spike, no setting planned.

## Migration Plan

Additive. Host mode and existing sandboxes are untouched. Rollback: delete the Docker files and
the README section; the two setup/reset tweaks are harmless to keep.

## Open Questions

- Registry and image name (GitLab registry, ghcr or other; public either way): chosen when the
  facilitator first publishes.
