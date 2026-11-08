# Docker mode — play notes (add-docker-mode, tasks 4.x)

## 4.2 Automated play from a fresh clone (2026-11-08)

Fresh clone of `explore-docker-dojo` at `5ed0080`, played with the README's commands; the band's
buttons replaced by the commands they run (`tools/dojo.ts`), terminal 2 by `claude -p`.

- Start: `cp .env.example .env` (`DOJO_NAME=Dmytro Podyachiy`), `docker compose build`,
  `docker compose up -d`. The container's git user name is the `.env` name, local time is Paris,
  `sandbox/` holds only `.gitkeep`.
- Step 0: `setup-apply --prefix dp`: new-sandbox setup in the mounted folder, nine checks ✓,
  gate 00 PASS with its `guard` check, sandbox at one commit (`initial catalog app`).
- Steps 1 to 5: `rescue-apply` (after `freeze-apply` at steps 2, 3 and 4), then the step's gate
  script (`npm run gate -- <n> ../sandbox dp`), then `advance`. Every rescue applied and every
  gate passed (01 to 05 PASS, no failing check). The journey reached the bonus (step 6, Retro).
- Host side: `sandbox/` shows the skills (`dp-plan`, `dp-implement`, `dp-review`, `dp-archive`),
  `.sdd/changes/t2-services-list-format/` and the sandbox's git history (nine commits); files
  belong to the host user; the clone's own `git status` stays clean.
- Restart: `docker compose down`, `docker compose up -d`: the dojo's state resumes on the bonus
  (« 👋 Bon retour, dp ! On reprend où tu en étais. »).

With the author logged in once in the fresh clone (`docker compose exec dojo claude`, `/login`):
- Guard: asked to run `head -1 /workspace/dojo/package.json` in terminal 2's Bash sandbox, the
  command is denied before it runs (`Permission to use Bash … has been denied`). Asked for an
  indirect path (`${D}jo`), Claude refuses on its own (CLAUDE.md). Gate 00's `guard` check passed.
- skill-creator: its validator crashed with `ModuleNotFoundError: No module named 'yaml'`. The
  scripts' only non-standard import is `yaml`: the image now installs `python3-yaml`. After the
  rebuild, `python -m scripts.quick_validate .claude/skills/dp-plan` runs (it reports the
  reference skill's `model:` frontmatter key as unexpected: a dojo matter, the same in host mode).
- Session extract: `tools/dojo.ts sessions --sandbox ../sandbox --skill dp-plan` finds the three
  sandbox sessions in the config volume (`projects/-workspace-sandbox`, claude 2.1.316).

## 4.1 README commands on the fresh clone (2026-11-08)

Every Docker command of the README ran as written: `cp .env.example .env`, `docker compose up -d`,
terminal 1 (`docker compose exec dojo claude`, login by the author), terminal 2
(`docker compose exec -w /workspace/sandbox dojo claude`, through `claude -p`), `down` / `up -d`,
`docker compose exec dojo npm run reset -- --yes` (sandbox emptied to `.gitkeep`, `.dojo/`
emptied) and `docker compose down -v` (both volumes removed). The clone's `git status` stayed clean.

## 4.3 Host mode in the same clone (2026-11-08)

After the Docker play and its reset: `dojo/` is identical to main (`git diff origin/main --stat
-- dojo` empty); in host mode `npm ci` and `setup-apply --prefix dp` pass the nine setup checks;
`npm test` 536/536, `npm run band:check` and `npm run solutions:check` pass (with
`sandbox-template` dependencies installed for the tests).

## 4.4 Author play-through (2026-11-08)

The author cloned the branch into `/tmp/dojo-docker-test` and followed the README's Docker
commands: steps 0 and 1 OK in both terminals, then stopped there.

Feedback: drop `cp .env.example .env` from the README: the dojo already asks for the prefix, so
the step is not worth it. Done: the README starts with `docker compose up -d`; `.env` stays
optional (`DOJO_NAME`, `TZ`) and `.env.example` documents it.
