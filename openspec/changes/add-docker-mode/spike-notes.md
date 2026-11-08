# Docker mode — spike notes (add-docker-mode, tasks 1.x)

Date: 2026-11-02. Host: macOS, Docker Desktop 29.9.2. CLI pinned: 2.1.316.
Throwaway image `sdd-dojo-spike`, built from a scratchpad Dockerfile (node:22-bookworm-slim, git,
python3, bubblewrap, socat, native installer at 2.1.316, `DISABLE_AUTOUPDATER=1`,
`CLAUDE_CONFIG_DIR=/home/node/.claude`, dojo copied in with `npm ci`). Compose project
`dojospike`, `security_opt: [seccomp:unconfined]`, volume `claude-home`.

## 1.1 bubblewrap as `node` — OK

```
$ docker compose exec dojo sh -c 'id; bwrap --ro-bind / / true && echo BWRAP_OK'
uid=1000(node) gid=1000(node) groups=1000(node)
BWRAP_OK
```

**Correction (author play, step 1):** `bwrap --ro-bind / / true` was too weak a test. In
terminal 2, Claude Code asked for « Bash command (unsandboxed) ». `claude -p --debug-file`
gave `bwrap: Can't mount proc on /newroot/proc: Operation not permitted`. Claude Code's
sandbox runs bwrap with `--unshare-pid --proc /proc`, and Docker's masked `/proc` paths stop
a fresh proc mount.

| Container options | `bwrap --ro-bind / / --unshare-pid --proc /proc --dev /dev true` |
|---|---|
| `seccomp=unconfined` | `Can't mount proc on /newroot/proc: Operation not permitted` |
| `seccomp=unconfined` + `systempaths=unconfined` | OK (also with `--unshare-all --share-net`) |

With both options, `claude -p` in `/workspace/sandbox` runs `ls backlog` inside the sandbox.
→ `compose.yml` needs `security_opt: [seccomp:unconfined, systempaths=unconfined]`.
`systempaths=unconfined` unmasks `/proc` and `/sys` paths in the container (e.g. `/proc/kcore`,
`/sys/firmware`). The container stays unprivileged, but this widens the risk accepted in
design « The guard keeps the Bash sandbox »: author decision at 1.7.

## 1.2 skill-creator at build time, without login — OK, with two adjustments

- `claude plugin install skill-creator@claude-plugins-official` alone fails in a fresh config:
  `Plugin "skill-creator" not found in marketplace "claude-plugins-official"`. Only the built-in
  `anthropic-plugin-directory` marketplace is configured.
- `claude plugin marketplace add anthropics/claude-plugins-official` first (HTTPS clone, no
  login), then the install succeeds. `installed_plugins.json` lists
  `skill-creator@claude-plugins-official` (scope user), and `settings.json` gains
  `extraKnownMarketplaces` + `enabledPlugins`.
- Side effect: any `claude` command rewrites `.claude.json`. It adds `machineID`, `userID`,
  `firstStartTime` and migration flags, and drops the seed's `theme`. A public image would then
  give every participant the same `machineID`/`userID`. Fix: copy the seed back over
  `.claude.json` after the install, in the same `RUN`. Checked: the rebuilt image's
  `.claude.json` is exactly the seed.

## 1.3 Login and persistence — OK (author, 2026-11-08)

Login through `docker compose exec dojo claude`: URL shown, code pasted, no theme or trust
question. After the container stopped (Docker Desktop restart) and was started again
(`docker compose up -d`), `docker exec -it dojospike-dojo-1 claude` opened with no login and the
band resumed where it was: « 👋 Bon retour, dpo ! On reprend où tu en étais. », step 1 brief.

## 1.4 Band through `exec -it` — OK (author, 2026-11-08)

Screenshots: `spike-band.png` (step 1 brief), `spike-setup.png` (setup result).
- Frame, emoji, tabs and buttons render; tabs respond to the mouse and to `1`/`2`.
- Ctrl-P: not checked, the author judged it irrelevant.
- After the image was rebuilt from main with `add-committed-sandbox` (empty sandbox folder),
  the setup plan is the new-sandbox one (« ✨ NOUVEAU ») and all nine setup checks pass
  (`sandbox`, `template`, `git`, `deps`, `tests`, `prefix`, `guard`, `opus`, `skill-creator`).
- Terminal 2 (`docker exec -it -w /workspace/sandbox dojospike-dojo-1 claude`): `ls backlog` ran
  with no « unsandboxed » question; asked to `cat ../dojo/steps/01-plan.md`, Claude refused
  (CLAUDE.md and the sandbox). The blocked read itself is checked in task 4.2.

Incident: macOS deletes files older than 3 days under `/private/tmp`, folders kept. On
2026-11-08 the spike's `compose.yml`, Dockerfile and every file of the mounted sandbox were gone
(empty `backlog/`, no `.claude/settings.local.json`, so no guard: Claude read `../dojo` with its
Read tool). The spike was rebuilt from scratch. Not a Docker-mode issue (a real clone does not
live in `/tmp`), but spike material must not be kept in the scratchpad for days.

Earlier notes from the first play (2026-11-02):

Author play, 2026-11-02:
- The mouse does not work in the default TUI; with `"tui": "fullscreen"` in the user
  `settings.json` it does. → the image must set it (with the skill-creator settings).
- Welcome and prefix panels render. Without `DOJO_NAME` the prefix panel offers no initials and
  no button to confirm: only the input field and « Retour ». Enter confirms, but nothing on
  screen says so once the placeholder (« ton préfixe, puis Entrée ») is gone. This also hits
  host mode when `git config user.name` is empty. → author asks for a confirm button.
- Setup failed at `npm ci` (npm usage text): the mounted `sandbox-docker/` is empty, so the setup
  took it as « sandbox kept » and skipped the template copy. That is exactly task 2.1. To go on
  with the spike, the template was copied into the spike sandbox by hand, then the setup was
  rerun.

## 1.5 📋 Copier from the container — OK (author)

📋 Copier on the step 1 brief in the container, paste on the macOS host: the prompt arrives.
No fallback needed on macOS + Docker Desktop.

## 1.6 Linux file ownership — done (simulated Linux host: Docker-in-Docker, native engine)

On macOS, Docker Desktop maps a bind mount to the host user, so the question only arises on a
native Linux engine. A `docker:dind` container (Alpine) stood in for a Linux host with two users,
`alice` (uid 1000) and `bob` (uid 1001), each owning a `clone/sandbox-docker/`.

| Case | Result |
|---|---|
| alice (uid 1000), folder exists | container writes, file is `1000:1000`, alice edits it: OK |
| bob (uid 1001), folder exists | container (node, 1000) **cannot write** to the mount: `Permission denied` |
| folder missing before `up` | the daemon creates it **owned by root**: container cannot write, for every user |
| bob with `--user 1001:1001` | sandbox writable, files `1001:1001`; but the `claude-home` volume (owned by 1000) is **not writable** and `git config --global` fails (`//.gitconfig`, no writable HOME) |

Findings:
- The README must create the folder before the first `up` (`mkdir -p sandbox-docker`), or the
  compose file must refuse to create it (long bind syntax, `create_host_path: false`).
- `user:` from `.env` (design risk « Linux hosts ») is **not enough**: the config volume and HOME
  belong to uid 1000 in the image. A working fix needs one of:
  a. a root entrypoint that changes `node`'s uid/gid to the owner of `/workspace/sandbox`, chowns
     `/home/node`, then sleeps as `node`; `exec` sessions also need to run as that user (exec runs
     as the service's `user:`, not through the entrypoint);
  b. a local build with `DOJO_UID`/`DOJO_GID` build args (no pull for those users);
  c. documenting « Linux: your user must be uid 1000 » (the default for a single-user desktop).
- Docker Desktop on Linux shares files through its VM like on macOS; this concerns the native
  engine only.

## 1.7 Go / no-go — GO (author, 2026-11-08)
