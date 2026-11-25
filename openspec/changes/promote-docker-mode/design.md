# Design

## Context

See proposal.md (Why). Docker mode today (archived change `2026-11-08-add-docker-mode`, spec
`dojo-docker`): one long-running container, built locally by `docker compose up -d`, image user
`node` (uid 1000), workdir `/workspace/dojo`; terminals are `docker compose exec dojo claude` and
`docker compose exec -w /workspace/sandbox dojo claude`. Because `claude` is the exec'd process,
`/exit` drops the participant back on the host, so every « quitte claude (`/exit`), relance
`claude` » of steps 1–5 needs the long Docker command instead, which the band does not say.

Commands the dojo shows today (all in host form):
- `steps/00-setup.md`: the two-terminal box (`cd dojo && claude`, `cd sandbox && claude`) and the
  band's « Vue d'ensemble » (`Terminal 2 : cd sandbox && claude`);
- `steps/01-plan.md`: « Ouvre un 2ᵉ terminal, depuis le dossier cloné : `cd sandbox && claude` »
  (À faire) and « Ouvre le terminal 2 : `cd sandbox && claude` » (Bandeau);
- steps 1–5: « `/exit`, `claude` » for a fresh session;
- `tools/screens.ts` / `tools/dojo.ts`: `npm run reset -- --yes`, « relance claude dans dojo/ »;
- `.claude/hooks/session-start.mjs`: « Mets Claude Code à jour… » (no band) and « npm ci dans
  dojo/ » (no node_modules); the band's `noDeps` message;
- `.claude/agents/dojo-facilitator.md`: Claude Code version check, `npm run reset`.

## Goals / Non-Goals

**Goals:**
- One sentence of difference between modes: how to open a terminal. Everything else the band says
  works as written in a container shell.
- Host-mode panels byte-identical to today (snapshots unchanged).
- Any Linux uid can play, without a `.env` step.

**Non-Goals:**
- Publishing the image (stays `build:` + local tag; the « Image pulled or built » requirement is
  untouched).
- Changing prerequisites wording beyond Docker (Teams vs other plans is for `add-self-guided-intro`).
- Running the dojo itself differently in Docker (gates, judge, guard unchanged).

## Decisions

### D1. Terminals are container shells, opened in `/workspace`

Terminal command: `docker compose exec -u node dojo bash` (see D3 for `-u node`), image `WORKDIR
/workspace`. Then terminal 1 is `cd dojo && claude`, terminal 2 `cd sandbox && claude`, and
`/exit` + `claude`, `npm run reset -- --yes`, `npm ci` in `sandbox/` all work as written.

Alternatives: keep `exec … claude` and add a Docker form of every « relance claude » in steps
1–5 (many placeholders, long lines, still breaks the muscle memory the band teaches); a wrapper
script (rejected in add-docker-mode: no `.sh` to run).

### D2. One placeholder, `{shell}`, filled by the dojo tool from `DOJO_RUNTIME`

`compose.yml` sets `DOJO_RUNTIME=docker`; `docker compose exec` inherits it, so the band mod's
`process.run` of the dojo tool and the hooks see it. `tools/content.ts` fills `{shell}` when it
loads the step files (`fillRuntime`, called by `parseStep`), not in `fill()`: `fill()` never sees
the setup texts (big picture), while loading covers every screen and panel at once:
- host: empty string;
- docker: `` `docker compose exec -u node dojo bash`, puis `` (with its trailing space).

Drafts (host renders exactly today's text):
- `01-plan.md` À faire: « ① Ouvre un 2ᵉ terminal, depuis le dossier cloné : {shell}`cd sandbox && claude` »
- `01-plan.md` Bandeau: « ① Ouvre le terminal 2 : {shell}`cd sandbox && claude` » (wraps in Docker
  mode; the band wraps lines, see dojo-band « Lines wrapped to the terminal »)
- `00-setup.md` Bandeau, Vue d'ensemble: « Terminal 2 : {shell}`cd sandbox && claude`, là où tu construis. »
- `00-setup.md` full Vue d'ensemble: the ASCII boxes keep their width; a line `{shell-line}` under
  them becomes « 🐳 Chaque terminal : `docker compose exec -u node dojo bash` depuis le dossier
  cloné » in Docker mode. A line that holds only a placeholder resolving to empty is dropped, so
  host output is unchanged.

The runtime is read once (`process.env.DOJO_RUNTIME === "docker"`) as the default of
`loadSteps(root, runtime)`, so tests render both modes without touching the environment
(`parseStep` defaults to host).

Alternative: a « Docker » section in each step file (duplicated text that drifts).

### D3. Linux uid alignment in the entrypoint, container started as root

The container's main process starts as root (compose `user: root`, Dockerfile keeps `USER node`
for build steps). `docker/entrypoint.sh`:
1. reads the uid/gid owning `/workspace/sandbox`;
2. if it is not 0 and differs from `node`'s, `groupmod`/`usermod` `node` to it and `chown -R` the
   paths the image owns as uid 1000 (`/home/node`, the `claude-home` and `dojo-progress` volumes,
   `/workspace/dojo`) — only when the uid changes, so later starts are instant;
3. sets the git user name from `DOJO_NAME` for `node` (today's behaviour);
4. `exec`s `sleep infinity`.

Shells must then run as `node`: hence `-u node` in the terminal command (`docker compose exec`
defaults to the container's user, root). On Docker Desktop (macOS, Windows), the spike checks what
owner the bind mount reports; the alignment must be a no-op or harmless there.

Alternatives: `user: "${DOJO_UID}:${DOJO_GID}"` from `.env` (an extra manual step, and `node`'s
home and volumes stay uid 1000); documenting « uid 1000 only » (today, not acceptable for public
sharing); a root shell that drops to `node` from `/root/.bashrc` (hidden magic; kept as fallback
if the spike finds `-u node` error-prone).

### D4. Host-only advice gated on the runtime

- `session-start.mjs`: in Docker mode the « no band » line says « relance claude depuis dojo/, puis
  /dojo » without the update advice; the « npm ci dans dojo/ » line cannot fire (the image holds
  `node_modules`), left as is.
- `dojo-facilitator.md`: its « no band » fix says the version check is host mode only (the image
  pins it). It learns the mode from `npx tsx tools/dojo.ts context`, which it already runs first
and which adds `"runtime": "docker"` in Docker mode only (its Bash rules allow no `echo`).
- Band `noDeps`: unchanged (cannot happen in Docker).

### D5. README: two modes side by side

`## Démarrer` offers two subsections at the same level, « Sur ta machine » and « Avec Docker »,
each with prerequisites and start commands; « Recommencer de zéro » gives both forms. The Docker
part keeps: what is shared (`sandbox/` only), why seccomp/system paths are relaxed, stop/resume,
`down -v`, « reset before switching modes ». It drops: the ⚠️ warning, the uid 1000 line, the
correspondence table, « testé sur macOS » becomes a plain fallback sentence for 📋.

## Risks / Trade-offs

- [`-u node` forgotten → root shell, files in `sandbox/` owned by root] → the README command is
  copy-pasted; the spike tests the `/root/.bashrc` fallback; gate 00 would surface write errors.
- [`chown -R /workspace/dojo` slow on first start with a new uid] → measured in the spike; only
  `node_modules` is large, done once per volume/uid.
- [Docker Desktop bind mounts report an unexpected owner (root or the host uid)] → skip alignment
  when the owner is 0; the spike runs on macOS before any dojo edit.
- [Wrapped step 1 band line in Docker mode] → accepted; the band wraps by design.
- [Existing Docker players' muscle memory] → README only; volumes and image tag unchanged.

## Migration Plan

Rebuild with `docker compose up -d --build` (the image changes: workdir, entrypoint). Volumes are
kept: the entrypoint realigns ownership if needed. Rollback: previous commit's compose and image.
At archive, hand-edit the Purpose of main spec `dojo-docker` (drop « experimental »).
