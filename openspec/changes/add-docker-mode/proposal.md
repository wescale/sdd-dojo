# Proposal

## Why

Today the dojo runs on the participant's machine, in their own Claude Code: their user skills,
global `CLAUDE.md`, MCP servers and CLI version all leak into both sessions, and the workshop is
only tested on one CLI version (design §13, « settings key names drift across Claude Code
versions »). Some participants also hesitate to run an agent with write access next to their own
files. An optional Docker mode gives them a clean, pinned and isolated environment, while the
host mode stays exactly as it is (design §2 two-terminal model, §4 repo layout).

## What Changes

- **Two modes, the participant's choice.** Host mode (`cd dojo && npm ci && claude`) is
  unchanged and stays the default. Docker mode is an option described next to it in the README.
- **Docker image** (`docker/Dockerfile`): Node, git, Python 3 (skill-creator's scripts), a
  pinned Claude Code with auto-update off, skill-creator preinstalled, bubblewrap and socat for
  the sandbox guard, and the dojo baked in with its dependencies. No uv. The root `.claude/`,
  `openspec/`, `feedback/` and any sandbox are kept out of the image.
- **Compose file** (`compose.yml` at the root): one long-running service, two
  `docker compose exec` sessions (terminal 1 in `dojo/`, terminal 2 in the sandbox). It declares
  both a published image and a local build, so `up` pulls when the image is published and builds
  from the clone otherwise.
- **Mounts**: only the sandbox is visible on the host, as `sandbox-docker/` (git-ignored, so
  both modes can live in one clone). The dojo's progress and the Claude config (login,
  skill-creator, session transcripts) live in named volumes.
- **Auth**: `/login` inside the container on first launch, kept in the config volume. Onboarding
  and folder trust are pre-seeded so the first launch goes straight to the login.
- **Prefix suggestion**: an optional `DOJO_NAME` in `.env` gives the container a git user name.
- **Dojo tweaks, neutral in host mode**: an empty sandbox folder counts as absent (the setup
  copies the template into it); `npm run reset` empties a sandbox it cannot remove (a mount
  point); in Docker mode the band shows the Docker command instead of `cd sandbox && claude`.
- **Spike first**: band through `exec -it`, `ui.copy`, `/login` and persistence, Linux file
  ownership. A failed band or login stops the change before the dojo is touched.

## Capabilities

### New Capabilities
- `dojo-docker`: the optional Docker mode: image contents, compose service and mounts, auth and
  config persistence, the sandbox guard inside the container, and the commands the band shows in
  this mode.

### Modified Capabilities
- `dojo-setup`: an empty sandbox folder is set up like a missing one; `reset` empties a sandbox it
  cannot delete; the root README describes both modes.

## Impact

- New files: `docker/Dockerfile`, `docker/` seed config, `compose.yml`, `.dockerignore`,
  `.env.example`; `.gitignore` gains `sandbox-docker/` and `.env`.
- `dojo/tools/setup.ts` (empty folder), `dojo/tools/dojo.ts` (reset), the band text rendering
  (Docker command), with unit tests; README rewritten for two modes.
- No change to gates, rubrics, steps' content or the Catalog app: « no Docker » in the project
  context is about the Catalog stack, and Docker here is only a launcher.
- Facilitator: publishing the image (`docker push`) before a session is a manual, optional step.
