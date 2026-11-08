# Proposal

## Why

Today the dojo runs on the participant's machine, in their own Claude Code: their user skills,
global `CLAUDE.md`, MCP servers and CLI version all leak into both sessions, and the workshop is
only tested on one CLI version, while settings key names drift across Claude Code versions. Some
participants also hesitate to run an agent with write access next to their own files. An
**experimental** Docker mode gives them a clean, pinned and isolated environment, at their own
risk, while the host mode stays the default and is not touched.

## What Changes

- **Experimental, the participant's choice.** Host mode (`cd dojo && npm ci && claude`) stays the
  default. The README describes Docker mode next to it as experimental, at the participant's own
  risk.
- **No change to `dojo/`.** The band, the gates, the setup and reset stay as they are. The band
  keeps showing the host commands (`cd sandbox && claude`); the README gives their Docker form.
  The empty-sandbox and reset behaviour Docker needs comes from the separate change
  `add-committed-sandbox` on main (a committed `sandbox/` with a placeholder, an empty sandbox
  set up as a new one, reset that empties the folder), which this change is rebased on.
- **Docker image** (`docker/Dockerfile`): Node, git, Python 3 (skill-creator's scripts), a pinned
  Claude Code with auto-update off, skill-creator preinstalled (marketplace added first, then the
  seed `.claude.json` restored so no machine or user id is baked in), bubblewrap and socat for the
  sandbox guard, and the dojo baked in with its dependencies. No uv. The root `.claude/`,
  `openspec/` and any sandbox content are kept out of the image.
- **Compose file** (`compose.yml` at the root): one long-running service, two
  `docker compose exec` sessions (terminal 1 in `dojo/`, terminal 2 in the sandbox), with
  `seccomp:unconfined` and `systempaths=unconfined` so the guard's Bash sandbox runs. It declares
  both a published image and a local build.
- **Mounts**: the clone's own `sandbox/` is the only host folder the container sees. The dojo's
  progress and the Claude config (login, skill-creator, session transcripts) live in named volumes.
- **Auth**: `/login` inside the container on first launch, kept in the config volume. Onboarding
  and folder trust are pre-seeded.
- **Prefix suggestion**: an optional `DOJO_NAME` in `.env` gives the container a git user name.
- **Linux hosts**: the host user must be uid 1000 (the README says so); no uid remapping.

## Capabilities

### New Capabilities
- `dojo-docker`: the experimental Docker mode: image contents, compose service and mount, auth
  and config persistence, the sandbox guard inside the container, and the dojo left unchanged.

### Modified Capabilities
- `dojo-setup`: the root README describes both modes, Docker as experimental.

## Impact

- New files: `docker/Dockerfile`, `docker/` seed config and entrypoint, `compose.yml`,
  `.dockerignore`, `.env.example`; `.gitignore` gains `.env`. README rewritten for two modes.
- Nothing under `dojo/` changes. Depends on `add-committed-sandbox` being merged into main first.
- « No Docker » in the project context is about the Catalog stack; Docker here is only a launcher.
- Facilitator: publishing the image (`docker push`) before a session is a manual, optional step.
