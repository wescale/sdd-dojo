# Spike notes (2026-11-17)

Spike files: `compose.yml` (`user: root`, `DOJO_RUNTIME: docker`), `docker/Dockerfile`
(`WORKDIR /workspace`), `docker/entrypoint.sh` (uid alignment, design D3). Fresh clone in
`~/dojo-spike`, image built with `docker compose up -d --build`.

## 1.1 Shell in the container (Docker Desktop, macOS)

- `docker compose exec -u node dojo bash` opens in `/workspace` as `uid=1000(node)`,
  `DOJO_RUNTIME=docker`.
- `cd sandbox && claude` runs Claude Code 2.1.316; when `claude` ends, the participant is back in
  `/workspace/sandbox`, still in the container, as `node`.
- `npm run reset -- --yes` from `dojo/` in a container shell empties the sandbox and the progress.
- `/exit` in a logged-in session: checked by the author, see 1.3.

## 1.2 Native Linux engine, host uid 1001

No Linux VM on this machine: the native engine is Docker-in-Docker (`docker:dind`, Docker 29.9.2,
Compose 5.6.1, privileged), with a host user `player` of uid 1001 owning the clone.

- First start: `dojo: node is now uid 1001 gid 1001 (2s)` in `docker compose logs`.
- Shell: `uid=1001(node)`; `/home/node`, `~/.claude`, `dojo/`, `dojo/.dojo`, `dojo/node_modules`
  owned by node.
- Setup in the dojo shell: all 9 checks of gate 00 pass (guard included).
- Host side: every file and folder created in `sandbox/` belongs to 1001.
- `docker compose down` then `up -d`: the container is recreated from the image, so the alignment
  runs again (2 s again, `find … ! -uid` only touches what the image layer reset). A file written
  in `~/.claude` before (stand-in for the login) is still there and writable; `.dojo/progress.json`
  is still there, writable, and `setup-check` passes again.

## 1.3 Docker Desktop, macOS

- The bind mount reports `0:0` (root) for `/workspace/sandbox` inside the container: the
  alignment is skipped, node stays 1000. No log line.
- Files node writes in `sandbox/` belong to the host user (501:20) on the host, as before.
- Gate 00: all 9 checks pass, `guard` included.
- 📋 Copier (author, real terminal, logged in): the step 1 prompt pastes on the Mac.
- `/exit` in a logged-in session (author): back in the container shell, `claude` restarts with
  no new login.

## 1.4 `-u node` or the `/root/.bashrc` fallback

`docker compose exec dojo bash` without `-u node` opens a root shell in `/workspace`: anything
created from there in `sandbox/` would be root-owned on a Linux host. The command is copy-pasted
from the README and the band, so the risk is a hand-typed command.

Recommendation: keep `-u node` (design D3), no `.bashrc` magic. The fallback stays possible later
if players trip on it.

Author's go (2026-11-17): 📋 Copier and `/exit` + `claude` work; `-u node` kept, no fallback.

## 5.1 Author play (2026-11-25)

Docker mode, played in the spike clone (`~/dojo-spike`, already logged in, setup already run
headless with prefix `dp`; step texts and `content.ts` copied into its container by hand): big
picture (Terminal 2 line with the shell command), step 1 brief (① with the shell command),
terminal 2 in the same container with no new login, `/exit` + `claude` in the container, the
skill run, ✅ Vérifier. Host mode in the main checkout: step 0 and the step 1 brief as before, no
Docker text.

Not played by the author on a fresh clone: first login on new volumes, first setup in Docker
mode, the Docker SessionStart line. Covered by the spike (1.1–1.3: setup and gate 00 green on
Docker Desktop and on a native Linux engine) and by the tests (hooks.test.ts). Author accepted
this as the go. No feedback to apply.
