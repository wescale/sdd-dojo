# Tasks

Commands run from the repo root unless stated otherwise. Before editing: `ListAgents` and
`git status` (parallel sessions), then branch `remove-dev-leftovers` from `main`. Never touch
`.claude/worktrees/`.

## 1. Eval harness

- [x] 1.1 Delete `dojo/evals/`; remove the `evals` script from `dojo/package.json`, `evals/**/*.test.ts` from `dojo/vitest.config.ts`, and `dojo/evals/reports/` from `.gitignore`. Validate: `test ! -e dojo/evals && ! grep -n 'evals' dojo/package.json dojo/vitest.config.ts .gitignore`
- [x] 1.2 Drop the eval mentions in `dojo/tools/README.md` (tree line, « tests, evals », `.dojo/` note) and the comments of `dojo/tools/progress.ts` and `dojo/tools/dojo.ts`. Validate: `! grep -rn -i '\bevals\?\b' dojo/tools dojo/gates dojo/solutions dojo/.claude dojo/CLAUDE.md`
- [x] 1.3 Run the dojo's checks. Validate: `cd dojo && npm test && npm run band:check && npm run solutions:check && npm run selftest:acceptance`

## 2. Notes and design draft

- [x] 2.1 Delete `feedback/` and `docs/`. Validate: `test ! -e feedback && test ! -e docs`
- [x] 2.2 Remove the design citations from live files per D3: header comments of `dojo/tools/{screens,progress,rescue}.ts`, `dojo/gates/0{1..4}.ts`, `dojo/gates/lib/{implement,review,plan-gate}.ts`, `dojo/solutions/tools/check-states.ts`; `dojo/tools/README.md`, `dojo/solutions/README.md`; `dojo/facilitator/notes.md` (its design pointer sentence). Validate: `! grep -rn -e 'design §' -e '§[0-9]' -e 'superpowers' dojo --include='*.ts' --include='*.md' --exclude-dir=node_modules && cd dojo && npm test`
- [x] 2.3 Edit `openspec/config.yaml` per D4 (context and proposal rule). Validate: `! grep -n -e 'superpowers' -e '§' openspec/config.yaml && openspec context --json`

## 3. Specs

- [x] 3.1 Validate the change before archive. Validate: `openspec validate remove-dev-leftovers --strict`
- [x] 3.2 Commit on `remove-dev-leftovers` (WeScale address, no co-author line), archive the change, and delete the emptied `openspec/specs/dojo-evals/` (D1). Validate: `openspec archive remove-dev-leftovers -y && test ! -e openspec/specs/dojo-evals`
- [x] 3.3 Hand-edit after archive: drop « (design §N) » from the Purpose of dojo-band, dojo-conductor, dojo-gates, dojo-progress, dojo-rescue, dojo-session-evidence, dojo-setup, dojo-step-implement, dojo-step-plan, dojo-step-review, sdd-artifacts; rename the two dojo-session-evidence scenarios per D2. Validate: `! grep -rn -e '§[0-9]' -e 'design doc' -e 'Eval sandbox' -e 'Headless judge' -e 'eval harness' openspec/specs && openspec validate --specs --strict`

## 4. Branches

- [x] 4.1 Fast-forward `main` to `remove-dev-leftovers`, then delete the merged branches `add-bonus-retro`, `add-facilitator-kit`, `add-step-4-archive`, `add-step-5-unknowns` and `remove-dev-leftovers` with `git branch -d`. Validate: `git branch` lists only `main`, `backup/main-before-email` and `explore-docker-dojo`

## Workflow follow-up

- Push `main` only when the author asks.
- Tell the explore-docker session that `dojo/evals/` and the design draft are gone from `main`.
