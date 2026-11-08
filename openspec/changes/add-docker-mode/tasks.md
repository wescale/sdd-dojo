# Tasks

## 1. Spike (throwaway, go / no-go)

- [x] 1.1 Build a throwaway image in the scratchpad (design « Image contents ») with the pinned CLI and the dojo copied in, start it with `seccomp:unconfined`, and record in `spike-notes.md` (this change folder) that `bwrap --ro-bind / / true` succeeds as `node` (`docker compose exec dojo bwrap --ro-bind / / true`)
- [x] 1.2 Check `claude plugin install skill-creator@claude-plugins-official` works at build time without login, and record the result (`docker compose exec dojo cat /home/node/.claude/plugins/installed_plugins.json`)
- [x] 1.3 Log in through `docker compose exec dojo claude` (URL shown, code pasted), then `down` / `up -d` and reopen: no second login, no theme or trust question; record it in the spike notes
- [x] 1.4 Play the welcome, prefix and setup panels through `exec -it` in a real terminal: frame, emoji, tabs and buttons render and respond, Ctrl-P reaches Claude Code, and terminal 2 asks no « unsandboxed » question; record it with a screenshot in the spike notes
- [x] 1.5 Press 📋 Copier on the step 1 brief in the container and paste on the host; record whether it works, else that the « 📋 Prompt » view is selectable
- [x] 1.6 On a Linux host (or a Linux VM), check the owner of files created in the mounted sandbox and whether the host user can edit them; record the result
- [x] 1.7 Go / no-go with the author: decisions taken on 2026-11-08 and folded into design.md (experimental mode, no change to `dojo/`, `./sandbox` mounted, `seccomp:unconfined` + `systempaths=unconfined` accepted, Linux uid 1000 documented); confirm the go once 1.3 and 1.4 pass

## 2. Base on add-committed-sandbox

- [x] 2.1 Once `add-committed-sandbox` is merged into main, rebase on it, rewrite the `dojo-setup` « Root README » delta from main's current text, and check that this branch changes nothing under `dojo/` (`git rebase main && git diff main --stat -- dojo && openspec validate add-docker-mode --strict && cd dojo && npm test && npm run band:check && npm run solutions:check`)

## 3. Image and compose

- [x] 3.1 Write `docker/Dockerfile` (marketplace add, then skill-creator install, then the seed `.claude.json` copied back in the same `RUN`), the seed `.claude.json`, the entrypoint (`DOJO_NAME` to git user name) and `.dockerignore`; verify `docker compose build` succeeds and `docker compose run --rm dojo sh -c 'claude --version; ls -A /workspace; ls -a /workspace/dojo; cat $CLAUDE_CONFIG_DIR/.claude.json'` shows the pinned version, `dojo` and `sandbox` only, an empty `dojo/.dojo/` (the volume's mount point, owned by `node`), and the seed without `machineID` nor `userID`
- [x] 3.2 Write `compose.yml` (service `dojo`, `image:` tagged with the dojo release date + `build:`, image labels with the CLI version and git commit, `security_opt: [seccomp:unconfined, systempaths=unconfined]`, `./sandbox` bind mount, volumes `dojo-progress` and `claude-home`, `DOJO_NAME` and `TZ` from `.env`, `TZ` defaulting to `Europe/Paris`), `.env.example`, and add `.env` to `.gitignore`; verify `docker compose up -d && docker compose exec dojo bwrap --ro-bind / / --unshare-pid --proc /proc --dev /dev true` succeeds, then that the dojo's suite passes in the container once its test-only inputs, which the image leaves out, are added to the running container (`docker compose cp .gitignore dojo:/workspace/.gitignore && docker compose exec dojo sh -c 'npm ci --prefix /workspace/dojo/sandbox-template && npm test --prefix /workspace/dojo'`)
- [x] 3.3 Verify the image holds nothing personal (dojo-docker « Nothing personal in the image »): after a Docker play-through with a `.env`, rebuild, then check `docker run --rm <image> ls -a /home/node/.claude` shows no `.credentials.json`, `docker run --rm <image> cat /home/node/.claude/.claude.json` shows no `machineID` nor `userID`, `docker history --no-trunc <image>` and a `grep` of `docker save <image>` find none of the `.env` values, and `/workspace` holds no sandbox content nor `dojo/.dojo`
- [x] 3.4 Verify isolation: with a user skill on the host, terminal 2 in the container lists none of the host's skills (plugins distributed by the organization are synced after login, as in host mode, and are expected), the image holds no `plugins/synced/` (`docker run --rm <image> ls /home/node/.claude/plugins`), and `docker compose exec dojo ls -A /workspace` shows only `dojo` and `sandbox`

## 4. README and full play

- [x] 4.1 Rewrite the root README in French with the two modes (dojo-setup « Root README »): host mode as today; Docker mode marked experimental and at the participant's own risk, with prerequisites (Linux: uid 1000), what is shared and why seccomp and system paths are relaxed, that plugins distributed by the participant's organization still load (they come with the login), the start / terminal 1 / terminal 2 commands, the table of band commands and their Docker form, switching modes means a reset, and fresh start (`docker compose exec dojo npm run reset -- --yes`, or `docker compose down -v`); verify every Docker command in it runs as written on a fresh clone
- [x] 4.2 Play steps 0 to 2 in Docker mode from a fresh clone with the README only: gate 00 passes with its `guard` check, `cat ../dojo/steps/01-plan.md` fails in terminal 2's Bash sandbox, the session extract finds the sandbox sessions at step 2, and `docker compose down` / `up -d` resumes the band where it was. Then reach the bonus with 🛟 Sauve-moi at steps 3, 4 and 5: each rescue installs its state in `sandbox/` and gates 03 to 05 pass in the container. Record it in `play-notes.md` (this change folder)
- [x] 4.3 Reset, then replay step 0 in host mode in the same clone and check nothing changed (`git diff main --stat -- dojo` is empty, then `cd dojo && npm test && npm run band:check && npm run solutions:check`)
- [x] 4.4 Author play-through in Docker mode and sign-off, recorded in `play-notes.md` (this change folder)

## Workflow follow-up

- Optional: the facilitator publishes the image once the registry name is chosen: bump the release date in `compose.yml`, commit, then `docker compose build && docker compose push` (never overwrite a published tag).
- Commit on branch `explore-docker-dojo` (rebased on `main`), then archive the change after the author's sign-off.
