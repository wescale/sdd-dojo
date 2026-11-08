# Design

## Context

See proposal.md for the motivation. Constraints from the current dojo that shape the container:

- Both sessions must share one Claude config folder: gate 00 looks for skill-creator in
  `$CLAUDE_CONFIG_DIR/plugins/installed_plugins.json` (`dojo/gates/00.ts`), and the session
  extract reads the sandbox transcripts in `$CLAUDE_CONFIG_DIR/projects/` (`dojo/tools/sessions.ts`).
- The sandbox path is `../sandbox`, relative to `dojo/`. Once `add-committed-sandbox` is on main,
  `sandbox/` is committed with a placeholder, the setup takes an empty (or placeholder-only)
  sandbox as a new one, and `npm run reset -- --yes` empties the sandbox and `.dojo/` instead of
  removing them. A mount point is then set up and reset like any other folder: this change needs
  nothing more from the dojo.
- The sandbox guard turns on Claude Code's Bash sandbox (`guardSettings` in `dojo/tools/setup.ts`),
  which on Linux runs bubblewrap with its own PID namespace and a fresh `/proc` (spike,
  `spike-notes.md`).
- skill-creator's scripts call `python` (`quick_validate.py`, `package_skill.py`, …).
- Band texts give the host terminal commands (`cd sandbox && claude`, `cd dojo && claude`) in
  `dojo/steps/00-setup.md` and `01-plan.md`; the setup screen's fresh-start command comes from
  `dojo/tools/screens.ts`. They stay as they are in Docker mode.
- Steps 3 to 5 and the bonus add nothing that depends on where the dojo runs: gates 03 to 05 and
  the rescue of states 3 to 5 (`dojo/tools/rescue.ts`, from `dojo/solutions/`) work inside the
  sandbox folder with `git` and file copies, and never remove or rename the folder itself.
- The band's mouse needs the fullscreen TUI; `dojo/.claude/settings.json` already sets
  `"tui": "fullscreen"` for terminal 1.

## Goals / Non-Goals

**Goals:**
- Same dojo in both modes: same gates, same panels, same sandbox guard, and not one line of
  `dojo/` changed for Docker.
- A participant who only has Docker and a Teams account reaches the welcome panel with the
  README's commands, and no shell script to trust.

**Non-Goals:**
- Support: Docker mode is experimental, at the participant's own risk.
- Docker commands in the band: participants read them in the README.
- Host mode and Docker mode on the same sandbox: switching modes means a reset.
- Linux hosts whose user is not uid 1000 (no uid remapping).
- Docker runtimes other than Docker Desktop (OrbStack, Colima, Podman): best effort, untested.
- A network firewall in the container, VS Code dev containers, tmux.
- CI publishing of the image.

## Decisions

### One container, two `exec` sessions

```
 HOST (clone)                        CONTAINER "dojo" (long-running)
 +---------------------+             +---------------------------------------+
 | README.md           |   build or  | /workspace/dojo/       (in the image) |
 | compose.yml         |   pull      |   node_modules/        (npm ci, build)|
 | docker/Dockerfile   | ----------> |   .dojo/    <-- volume dojo-progress  |
 | dojo/ ...           |             |                                       |
 | sandbox/  <------------ bind mount ---> /workspace/sandbox/              |
 |   .gitkeep          |             |                                       |
 +---------------------+             | /home/node/.claude/ <-- volume        |
                                     |   claude-home (CLAUDE_CONFIG_DIR)     |
  terminal 1: compose exec dojo claude          (cwd /workspace/dojo)       |
  terminal 2: compose exec -w /workspace/sandbox dojo claude                |
                                     +---------------------------------------+
```

The service runs `sleep infinity` as user `node`. `compose exec` allocates a TTY by default, so
the README gives plain commands. Alternatives: two services was rejected because both sessions
need the same config folder; tmux in one `run -it` adds a tool to learn; wrapper `.sh` scripts
were rejected by the author (participants distrust scripts run on their machine).

Container paths mirror the repo (`/workspace/dojo`, `/workspace/sandbox`) so the band's
`../sandbox`, the guard's real path and the transcripts' folder name work unchanged.

### The clone's `sandbox/` is the only shared folder

The container mounts the clone's committed `sandbox/` on `/workspace/sandbox`: the participant
sees their skills, plan, code and git history in the same folder as in host mode, the folder
exists from the clone (on Linux, Docker never creates it as root), and it belongs to the host
user. The dojo lives in the image (it cannot be edited by mistake and matches the tested version);
its progress and the Claude config are named volumes, so `docker compose down` keeps them and
`down -v` drops them.

Trade-off: a sandbox set up in one mode carries that mode's traces (the guard holds the dojo's
real path, `node_modules` holds Linux or macOS binaries). Switching modes is a fresh start
(`npm run reset -- --yes`). Rejected: a separate `sandbox-docker/` folder so both modes coexist
(extra mount name, extra `.gitignore` line, a folder Docker creates as root on Linux).

### The guard keeps the Bash sandbox (seccomp and system paths unconfined)

The image installs `bubblewrap` and `socat`; the service sets
`security_opt: [seccomp:unconfined, systempaths=unconfined]`. Spike (Docker Desktop 29.9.2):
Docker's default seccomp profile blocks bwrap's namespaces, and Docker's masked `/proc` paths
block the fresh `/proc` mount Claude Code's sandbox needs (`Can't mount proc on /newroot/proc`);
with both options, commands in terminal 2 run inside the sandbox. The guard then works as on the
host and gate 00 is unchanged.

Trade-off, accepted by the author for an experimental mode: the container's syscall filter is off
and `/proc` and `/sys` are unmasked (larger kernel attack surface), but it stays unprivileged (no
`--privileged`, no `SYS_ADMIN`) and the host still only shares `sandbox/`; on Docker Desktop the
kernel is a VM's. The README says why the options are there. Not pursued (no time, author
2026-11-08): a custom seccomp profile; the `/proc` unmasking has no finer-grained option anyway.

### Image contents

- Base `node:22-bookworm-slim`; `git`, `python3` with `python-is-python3` and `python3-yaml`
  (skill-creator's scripts call `python` and import `yaml`), `bubblewrap`, `socat`,
  `ca-certificates`, `curl`; `LANG=C.UTF-8`.
- Claude Code pinned to the README's minimum version, installed with the native installer at that
  version; `DISABLE_AUTOUPDATER=1`.
- `CLAUDE_CONFIG_DIR=/home/node/.claude`, so `.claude.json` (onboarding, trust) lives inside the
  config volume.
- skill-creator installed at build time, without login: `claude plugin marketplace add
  anthropics/claude-plugins-official`, then `claude plugin install
  skill-creator@claude-plugins-official` (the install alone fails: the marketplace is unknown in a
  fresh config). Any `claude` command rewrites `.claude.json` with a `machineID`, a `userID` and
  migration flags, so the same `RUN` copies the seed back over it: a seed that marks onboarding
  done and trusts `/workspace/dojo` and `/workspace/sandbox`. A named volume copies the image's
  folder content on first use, so a fresh volume starts with both.
- No `tui` setting in the image: terminal 1 gets it from `dojo/.claude/settings.json`.
- `TZ` from `.env`, `Europe/Paris` by default (compose `environment`): the band shows local times
  (« étape ouverte à 11:00 ») and the container runs in UTC otherwise. Node carries its own time
  zone data, so no `tzdata` package.
- The dojo's test-only inputs stay out of the image: `sandbox-template/node_modules` (gates 02 and
  03 tests link it) and the repository's `.gitignore` (reset tests read it). Participants never
  need them: the setup runs `npm ci` in their sandbox.
- The dojo copied to `/workspace/dojo` with `npm ci` run at build time (Linux binaries, no host
  `node_modules`). `.dockerignore` keeps out the content of `sandbox/`, `**/node_modules`,
  `dojo/.dojo`, the root `.claude/`, `openspec/`, `.env`, `.git`.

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
participant may see: no credential, no personal config, no machine or user id, no `.env`. The
login is personal (one Teams seat each) and is never baked in: it is made on the participant's
machine and kept in their config volume. `.env` is read by compose at run time only, never passed
as a build argument, and `.dockerignore` keeps it, the sandbox content and `dojo/.dojo` out of
the build context.

### Auth and identity

What comes with the login is not the host's: after `/login`, the CLI syncs the plugins the
participant's organization distributes into `plugins/synced/` of the config volume, and
Anthropic's skills come with the account. They load in both modes; the container only keeps out
the host's own config (user skills, `CLAUDE.md`, MCP servers, plugins). Checked in task 3.4: no
host skill listed, the organization's plugin listed, no `plugins/synced/` in the image.

First `claude` in terminal 1 asks for `/login`: with no browser, the CLI prints the URL and the
participant pastes the code. Credentials go to `.credentials.json` in the config volume and serve
both sessions. Rejected: mounting the host's `~/.claude` (Keychain on macOS, and it brings back
the user skills this mode avoids); `CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token` (needs the
CLI on the host, token in a plain file) stays possible through `.env` for the facilitator.

`git config user.name` feeds the prefix suggestion. The entrypoint sets the global git user name
from `DOJO_NAME` when it is set; otherwise the prefix panel offers no initials and the input field
is used.

### The band keeps the host commands

The band is not touched. Where it says `cd sandbox && claude` or `cd dojo && claude`, the README's
Docker section gives the equivalent, once:

| Band says | Docker mode |
|---|---|
| `cd dojo && claude` (terminal 1) | `docker compose exec dojo claude` |
| `cd sandbox && claude` (terminal 2) | `docker compose exec -w /workspace/sandbox dojo claude` |
| fresh start | `docker compose exec dojo npm run reset -- --yes` |

Rejected: a `DOJO_RUNTIME` switch that rewrites band texts (a dojo change, tests and a command map
to maintain for every new step, for an experimental mode).

### Linux hosts: uid 1000

Spike (simulated native Linux engine): files the container writes in the mount belong to uid
1000; a host user with another uid cannot share the folder with the container, and `user:` alone
does not fix it (the config volume and `$HOME` stay owned by 1000). The README asks Linux users
to be uid 1000 (the default on a single-user desktop). Rejected for an experimental mode: a root
entrypoint that remaps `node`'s uid, and a local build with uid build arguments. Docker Desktop on
Linux and macOS maps the mount to the host user and is not affected.

## Risks / Trade-offs

- [The band misbehaves through `docker exec -it`] → spike 1.4: renders and responds with the
  fullscreen TUI, which `dojo/.claude/settings.json` sets.
- [`$.ui.copy` fails in the container] → spike 1.5: works on macOS + Docker Desktop; elsewhere the
  « 📋 Prompt » view stays selectable.
- [`seccomp:unconfined` + `systempaths=unconfined` read as weaker isolation] → README states what
  is shared (only `sandbox/`) and why the options are there; the mode is experimental.
- [A participant switches modes on the same sandbox] → the guard or `node_modules` no longer fit;
  the README says to reset when switching.
- [Old config volume after an image upgrade keeps an older skill-creator] → `down -v` is the
  documented fresh start; acceptable for a 2-hour workshop.
- [The dojo changes on main but the release date in `compose.yml` is not bumped, so a pull gets
  an image whose dojo differs from the clone] → publishing is the only time an image reaches the
  registry, and its checklist starts with the bump; images built locally always match the clone.
- [Docker's `ctrl-p ctrl-q` detach sequence] → Docker forwards Ctrl-P when the next key is not
  Ctrl-Q; checked in spike 1.4.
- [`add-committed-sandbox` is not merged when this change is applied] → the image and compose
  tasks wait for it; without it, the setup takes the empty mount point as a kept sandbox.

## Migration Plan

Additive, after `add-committed-sandbox`. Host mode and `dojo/` are untouched. Rollback: delete
the Docker files and the README section.

## Open Questions

- Registry and image name (GitLab registry, ghcr or other; public either way): chosen when the
  facilitator first publishes.
