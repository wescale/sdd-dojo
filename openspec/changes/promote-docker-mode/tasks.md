# Tasks

Work on a branch `promote-docker-mode` from main. Fresh clones for tests go under `~/`, not
`/private/tmp` (purged after 3 days).

## 1. Spike and go/no-go (no dojo edit yet)

- [x] 1.1 Image: `WORKDIR /workspace`, compose `user: root` + `DOJO_RUNTIME=docker`; terminal command `docker compose exec -u node dojo bash` opens a shell in `/workspace` as `node`; verify `pwd`, `id`, `cd sandbox && claude` then `/exit` then `claude` stays in the container
- [x] 1.2 Entrypoint uid alignment (design D3) on a Linux engine with a host user of uid 1001 (a VM or a Linux runner): setup passes in terminal 1 and `stat -c %u sandbox/*` shows 1001 on the host; `down`/`up -d` keeps login and progress; record the first-start `chown` time
- [x] 1.3 Same image on Docker Desktop macOS: note the owner the bind mount reports, alignment is a no-op or harmless, gate 00 `guard` passes, 📋 Copier still works
- [x] 1.4 Decide `-u node` vs the `/root/.bashrc` fallback (D3), write the spike notes in `spike-notes.md` in this change, and get the author's go before group 2

## 2. Docker files

- [x] 2.1 `docker/Dockerfile`, `docker/entrypoint.sh`, `compose.yml` as validated by the spike; header comments no longer say « experimental »; image tag bumped; verify `docker compose up -d --build` then 1.1's checks
- [x] 2.2 No personal data in the image after a play-through (dojo-docker « Nothing personal in the image »): `docker history` and a listing of `/home/node/.claude` in a fresh container show no credential, machine id or `.env` value

## 3. Dojo texts by mode

- [x] 3.1 `{shell}` placeholder (and the empty-line rule for `{shell-line}`) in `dojo/tools/content.ts` (filled at load, see design D2), runtime read from `DOJO_RUNTIME` with a parameter for tests; unit tests for both modes in `tools/content.test.ts`; verify `cd dojo && npm test`
- [x] 3.2 `steps/00-setup.md` and `steps/01-plan.md` use the placeholders as drafted in design D2; host-mode snapshots in `tools/__snapshots__/` unchanged; verify `cd dojo && npm test`
- [x] 3.3 Docker-mode screens: a test renders the welcome big picture and the step 1 brief (screen and band panel) in Docker mode and checks they differ from host mode only on the terminal lines (dojo-conductor scenario); verify `cd dojo && npm test`
- [x] 3.4 `.claude/hooks/session-start.mjs`: in Docker mode the context line says « Docker mode » and the no-band advice has no update hint (dojo-band delta); test in `tools/hooks.test.ts`; verify `cd dojo && npm test`
- [x] 3.5 `.claude/agents/dojo-facilitator.md`: version check is host-only; terminal command in Docker mode; verify by reading the agent text and `cd dojo && npm test`
- [x] 3.6 Full checks green: `cd dojo && npm test && npm run band:check && npm run solutions:check`

## 4. README and docs

- [x] 4.1 `README.md`: both modes side by side (design D5), no ⚠️, no uid line, no correspondence table, Docker terminal command and « the band's commands then work as written »; verify against the dojo-setup « Root README » scenarios
- [x] 4.2 `dojo/facilitator/notes.md`: nothing says Docker is experimental; mention Docker as an option in « Avant la session »; verify `grep -ri "expériment" README.md dojo/facilitator/notes.md` returns nothing
- [x] 4.3 `openspec validate promote-docker-mode --strict`

## 5. Author play and sign-off

- [ ] 5.1 Author plays steps 0 and 1 in Docker mode from a fresh clone under `~/` (welcome → big picture → step 1 brief → terminal 2 with the band's commands → `/exit` + `claude` → ✅ Vérifier), then a host-mode run of step 0 to confirm nothing changed; feedback applied
- [ ] 5.2 Author's go recorded in this change (commit « docs: record the author's go on promote-docker-mode »)

## Workflow follow-up

- Archive the change; hand-edit the Purpose of `openspec/specs/dojo-docker/spec.md` to drop « experimental ».
- Fast-forward main and push; then propose `add-self-guided-intro`.
