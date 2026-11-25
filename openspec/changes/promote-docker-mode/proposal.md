# Proposal

## Why

The WeShare hands-on went well, and the repo is about to be shared outside WeScale, on WeScale's
GitHub. Outsiders will not have a facilitator next to them, and many will prefer not to install
Node and a given Claude Code version on their machine. Today Docker mode is marked experimental,
the band only gives host commands (the README holds a correspondence table), and a Linux user
whose uid is not 1000 cannot write in `sandbox/`. Docker mode must become a first-class way to
play.

## What Changes

- Docker mode is no longer experimental: the README presents both modes at the same level, with no
  warning and no correspondence table.
- Terminals in Docker mode are shells in the container (`docker compose exec dojo bash`), opened in
  `/workspace`. Every command the band already gives (`cd dojo && claude`, `cd sandbox && claude`,
  `/exit` then `claude`, `npm run reset -- --yes`) then works as written, in both modes.
- The compose file sets `DOJO_RUNTIME=docker`. The dojo reads it and, in Docker mode only, says how
  to open a terminal in the container where it says to open a terminal (welcome big picture,
  step 1), and drops host-only advice (updating Claude Code, `npm ci` in `dojo/`). Host mode
  screens stay byte-identical.
- On Linux, the container aligns its user with the owner of `sandbox/`, so any host uid can write
  there. The « uid 1000 » prerequisite goes away.
- **BREAKING** (for anyone who played Docker mode before): the README's Docker commands change
  (shell first, then the band's commands). The volumes and the image tag stay compatible.
- Out of scope: publishing the image to a public registry (it stays built locally by
  `docker compose up -d`), the self-guided intro (next change, `add-self-guided-intro`), any change
  to steps, gates, rubrics or stars.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dojo-docker`: no longer experimental; the « dojo is not changed » rule is replaced by « the band
  gives the mode's way to open a terminal »; terminals are container shells; any Linux uid works.
- `dojo-setup`: the README presents both modes as equals; the welcome big picture names the Docker
  way to open terminals in Docker mode.
- `dojo-band`: in Docker mode, the SessionStart « no band » advice does not tell the participant to
  update Claude Code (the image pins it).
- `dojo-conductor`: screens stay identical for everyone in a mode, with one runtime placeholder
  in step files filled by the dojo tool.

## Impact

- `compose.yml`, `docker/Dockerfile`, `docker/entrypoint.sh` (workdir, user alignment, env).
- `dojo/tools/content.ts` (runtime placeholder), `dojo/steps/00-setup.md`, `dojo/steps/01-plan.md`,
  `dojo/.claude/hooks/session-start.mjs`, `dojo/.claude/agents/dojo-facilitator.md`, screen
  snapshots and tests (`tools/*.test.ts`, `tools/__snapshots__/`).
- `README.md` (Docker section rewritten, both modes at the same level), `dojo/facilitator/notes.md`
  if it mentions the experimental status.
- Main specs `dojo-docker` (its Purpose sentence says « experimental »: hand-edited at archive),
  `dojo-setup`, `dojo-conductor`.
