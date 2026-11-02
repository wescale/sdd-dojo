# Tasks

## 1. Spike (throwaway, go / no-go)

- [ ] 1.1 Build a throwaway image in the scratchpad (design « Image contents ») with the pinned CLI and the dojo copied in, start it with `seccomp:unconfined`, and record in `feedback/docker-spike.md` that `bwrap --ro-bind / / true` succeeds as `node` (`docker compose exec dojo bwrap --ro-bind / / true`)
- [ ] 1.2 Check `claude plugin install skill-creator@claude-plugins-official` works at build time without login, and record the result (`docker compose exec dojo cat /home/node/.claude/plugins/installed_plugins.json`)
- [ ] 1.3 Log in through `docker compose exec dojo claude` (URL shown, code pasted), then `down` / `up -d` and reopen: no second login, no theme or trust question; record it in the spike notes
- [ ] 1.4 Play the welcome, prefix and setup panels through `exec -it` in a real terminal: frame, emoji, tabs and buttons render and respond, Ctrl-P reaches Claude Code; record it with a screenshot in the spike notes
- [ ] 1.5 Press 📋 Copier on the step 1 brief in the container and paste on the host; record whether it works, else that the « 📋 Prompt » view is selectable
- [ ] 1.6 On a Linux host (or a Linux VM), check the owner of files created in `sandbox-docker/` and whether the host user can edit them; record the result
- [ ] 1.7 Go / no-go with the author: stop the change if 1.1, 1.3 or 1.4 fails; otherwise fold the findings (copy fallback, `user:` from `.env`) into design.md

## 2. Dojo tweaks (neutral in host mode)

- [ ] 2.1 Setup: an empty sandbox folder gets the new-sandbox plan and the template copy, with a unit test for the empty folder and the existing « sandbox kept » test still green (`cd dojo && npm test`)
- [ ] 2.2 Reset: empty the sandbox or `.dojo/` when removing the folder fails as busy, with a unit test that simulates the busy folder (`cd dojo && npm test`)
- [ ] 2.3 Band commands: in `DOJO_RUNTIME=docker`, replace the terminal commands and the `rm -rf` fresh start by their Docker forms (design « Band commands in Docker mode »), with tests that the host render is unchanged, that the Docker render of steps 0–2 holds the Docker commands within the band width, and that an unmapped host command in a step file fails (`cd dojo && npm test && npm run band:check`)

- [ ] 2.4 ⚠️ Point d'attention : step 3 (and later steps) is developed on main in parallel. At every rebase of this branch on main, add the Docker form of each new terminal command in the new step files to the map, so the unmapped-command test stays green (`git rebase main && cd dojo && npm test && npm run band:check`)

## 3. Image and compose

- [ ] 3.1 Write `docker/Dockerfile`, the seed `.claude.json` and the entrypoint (`DOJO_NAME` to git user name), and `.dockerignore`; verify `docker compose build` succeeds and `docker compose run --rm dojo sh -c 'claude --version; ls /workspace; ls -a /workspace/dojo'` shows the pinned version, `dojo/` only, and no `.dojo`
- [ ] 3.2 Write `compose.yml` (service `dojo`, `image:` tagged with the dojo release date + `build:`, image labels with the CLI version and git commit, `security_opt`, `sandbox-docker/` bind mount, volumes `dojo-progress` and `claude-home`, `DOJO_RUNTIME`, `.env`), `.env.example`, and add `sandbox-docker/` and `.env` to `.gitignore`; verify `docker compose up -d && docker compose exec dojo npm test --prefix /workspace/dojo` passes
- [ ] 3.3 Verify the image holds nothing personal (dojo-docker « Nothing personal in the image »): after a Docker play-through with a `.env`, rebuild, then check `docker run --rm <image> ls -a /home/node/.claude` shows no `.credentials.json`, `docker history --no-trunc <image>` and a `grep` of `docker save <image>` find none of the `.env` values, and `/workspace` holds no `sandbox` content nor `dojo/.dojo`
- [ ] 3.4 Verify isolation: with a user skill on the host, terminal 2 in the container lists none of the host's skills; `docker compose exec dojo ls /workspace` shows only `dojo` and `sandbox`, and a host-mode `sandbox/` in the same clone is unchanged after a Docker setup (`git -C sandbox status` and `git -C sandbox log -1` on the host)

## 4. README and full play

- [ ] 4.1 Rewrite the root README in French with the two modes (dojo-setup « Root README »): host mode as today, Docker mode with prerequisites, what is shared, the start / terminal 1 / terminal 2 commands, the copy fallback, fresh start (`npm run reset -- --yes` in terminal 1, or `docker compose down -v` and emptying `sandbox-docker/`); verify every Docker command in it runs as written on a fresh clone
- [ ] 4.2 Play steps 0 to 2 in Docker mode from a fresh clone with the README only: gate 00 passes with its `guard` check, `cat ../dojo/steps/01-plan.md` fails in terminal 2, the session extract finds the sandbox sessions at step 2, and `docker compose down` / `up -d` resumes the band where it was; record it in `feedback/docker-mode.md`
- [ ] 4.3 Replay step 0 in host mode in the same clone and check nothing changed (`cd dojo && npm test && npm run band:check && npm run solutions:check`)
- [ ] 4.4 Author play-through in Docker mode and sign-off, recorded in `feedback/docker-mode.md`

## 5. Optional, if time is left

- [ ] 5.1 Try a custom seccomp profile (Docker's default plus `unshare`, `clone`, `setns`) instead of `seccomp:unconfined`: if `bwrap --ro-bind / / true` succeeds as `node` and gate 00's `guard` check passes with it, switch `compose.yml` to it and update design.md; otherwise record why in the spike notes (`docker compose exec dojo bwrap --ro-bind / / true`)

## Workflow follow-up

- Optional: the facilitator publishes the image once the registry name is chosen: bump the release date in `compose.yml`, commit, then `docker compose build && docker compose push` (never overwrite a published tag).
- Commit on branch `explore-docker-dojo` (rebased on `main`), then archive the change after the author's sign-off.
