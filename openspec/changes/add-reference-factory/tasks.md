# Tasks

## 1. Scaffolding and check helpers

- [x] 1.1 Create `dojo/solutions/` with `skills/`, `agents/`, `overrides/step-5/skills/`, `states/`, `notes/`, `tools/`, and add `solutions:build` and `solutions:check` scripts to `dojo/package.json` (both run with `tsx`). Verify with `cd dojo && npm run solutions:check -- --help`
- [x] 1.2 Write `dojo/solutions/tools/lib.ts`: frontmatter parser, `## Needs your call` item extraction (`[OPEN]`/`[DECIDED]`), scenario titles and WHEN/THEN counts from `spec-delta.md`, task checkboxes and trailing backticked commands, cited paths in `tasks.md`, and per-pass scenario verdicts and `[CRIT]`/`[IMPT]` lines in `review.md`. Cover each parser with fixture-based vitest tests in `tools/lib.test.ts`. Verify with `cd dojo && npx vitest run solutions/tools`

## 2. Factory static checks

- [x] 2.1 Implement the factory checks in `tools/check-states.ts` (`--factory-only`): valid frontmatter with `name` = folder/file name, `description` and `model: opus`; the `ref-` → `dp-` rename leaves no `ref-` and every `dp-*` name a file mentions exists; no `currentVersion`, `release-notes`, `environments`, `deploys` or `limit`; the step-1 `ref-plan` never mentions `ref-blindspot` or blind spots; every manifest path exists. Add a fixture test showing a dangling `ref-` reference is reported. Verify with `cd dojo && npx vitest run solutions/tools`

## 3. Reference factory

- [x] 3.1 Write `skills/ref-plan/SKILL.md` (step 1–4 version) to produce the `sdd-artifacts` change folder: `Needs your call` with `[OPEN]`/`[DECIDED]`, `Domain:` line, ≥ 2 WHEN/THEN scenarios, checkbox tasks ending with a backticked command, real paths only, and reuse of `.sdd/specs/` when present. Keep it under ~80 lines. Verify with `cd dojo && npm run solutions:check -- --factory-only`
- [x] 3.2 Write `skills/ref-implement/SKILL.md`: stop and list `[OPEN]` items, run tasks in order with their validation commands, tick boxes, write `notes.md` with `## Deviations`, and commit with `npm test` green. Verify with `cd dojo && npm run solutions:check -- --factory-only`
- [x] 3.3 Write `skills/ref-review/SKILL.md` and `agents/ref-reviewer.md` (read-only tools, gets only the change folder path, verdict per scenario title, `[CRIT]`/`[IMPT]` findings citing files). The skill writes `## Pass <n>` blocks, fixes, commits, and stops on a clean pass or after 3 passes. Verify with `cd dojo && npm run solutions:check -- --factory-only`
- [x] 3.4 Write `skills/ref-archive/SKILL.md`: refuse when a task is unticked, merge scenarios into `.sdd/specs/<domain>/spec.md` (replace same-title scenarios), move the folder to `.sdd/archive/<YYYY-MM-DD>-<id>-<slug>/`, and commit. Verify with `cd dojo && npm run solutions:check -- --factory-only`
- [x] 3.5 Write `agents/ref-blindspot.md` (D5: grep every touched identifier repo-wide, report `path:line — symbol — why — covered by a test?`) and `overrides/step-5/skills/ref-plan/SKILL.md` (step-1 plan plus dispatching `ref-blindspot` and turning uncovered consumers into `[OPEN]` questions). Verify with `cd dojo && npm run solutions:check -- --factory-only` and `diff dojo/solutions/skills/ref-plan/SKILL.md dojo/solutions/overrides/step-5/skills/ref-plan/SKILL.md` showing only the blindspot additions
- [x] 3.6 Write `skills/ref-auto/SKILL.md`: one subagent per phase with "Read `.claude/skills/ref-<phase>/SKILL.md` and follow it for `<id>`", and a stop with the question when the plan leaves an `[OPEN]` item. Verify with `cd dojo && npm run solutions:check -- --factory-only`
- [x] 3.7 Write `manifest.json` (steps 1–6: components `{from,to}` and snapshot path; step 5 installs `ref-blindspot` and the override `ref-plan`). Verify with `cd dojo && npm run solutions:check -- --factory-only`

## 4. Build script

- [x] 4.1 Write `tools/build-states.ts` per D7: temp work dir outside the repo, template or `states/step-<from-1>` as the base, `npm ci`, `git init` and an initial commit, cumulative manifest install, `claude -p` with `--model opus --setting-sources project --permission-mode acceptEdits` and the tool allowlist, a pause on `[OPEN]` after steps 1 and 6, a snapshot that excludes `.git/.claude/node_modules`, and `states/build-log.json`. Verify with `cd dojo && npm run solutions:build -- --dry-run`, which prints the per-step commands and touches no file
- [x] 4.2 Smoke-test headless skill invocation: run step 1 only (`npm run solutions:build -- --only 1`) and confirm `/ref-plan T1` triggered the skill (change folder created) with no global plugin or hook in the session's init output. If it did not trigger, switch the prompt to the D4 "Read … and follow it" fallback and record the outcome in `dojo/solutions/README.md`. Verify with `ls $TMPDIR/sdd-dojo-build/sandbox/.sdd/changes/`

## 5. Snapshots (real Opus runs)

- [x] 5.1 Build and check `states/step-1/`, answering any `[OPEN]` item from the ticket's intent (it is recorded as `[DECIDED]`). Verify with `cd dojo && npm run solutions:check -- --step 1`
- [x] 5.2 Build and check `states/step-2/`: `npm test` green, T1 suite green, all boxes ticked, `notes.md`. Verify with `cd dojo && npm run solutions:check -- --step 2`
- [x] 5.3 Build and check `states/step-3/`: `review.md` with ≥ 1 pass, every scenario title with a verdict, CRIT/IMPT labels, fix commits if any. Verify with `cd dojo && npm run solutions:check -- --step 3`
- [x] 5.4 Build and check `states/step-4/`: T1 scenarios in `.sdd/specs/<domain>/spec.md`, `.sdd/archive/<date>-t1-*`, no `.sdd/changes/t1-*`, and only `.sdd/` differs from step 3. Verify with `cd dojo && npm run solutions:check -- --step 4` and `diff -rq dojo/solutions/states/step-3 dojo/solutions/states/step-4`
- [x] 5.5 Build and check `states/step-5/`: the T2 proposal has an `[OPEN]` item mentioning `release-notes`. If it does not, improve `ref-blindspot` and rebuild until two consecutive builds pass. Verify with `cd dojo && npm run solutions:check -- --step 5`
- [x] 5.6 Build and check `states/step-6/`: T1 and T3 suites green, T3 archived, and its plan cites a file under `.sdd/specs/`. Verify with `cd dojo && npm run solutions:check -- --step 6`
- [x] 5.7 Corrupt a temp copy of `states/step-2/` (untick one box) and confirm the check reports it and exits non-zero. Verify with `cd dojo && npm run solutions:check -- --step 2 --states <tmp-copy>; echo $?`

## 6. Rescue notes and docs

- [x] 6.1 Write `notes/step-1.md` … `step-6.md` in French (< 30 lines each): what the reference does, the one or two habits worth copying, and for step 3 why the reviewer runs in a fresh context and how the loop stops. Verify with `wc -l dojo/solutions/notes/*.md`
- [x] 6.2 Write `dojo/solutions/README.md` (facilitator-facing, English): layout, manifest format, prefix rule, how to rebuild (`solutions:build`, `--from`, answering `[OPEN]`), how to check, and the headless findings from 4.2. Verify that the documented commands run as written with `cd dojo && npm run solutions:check`

## 7. Integration check

- [x] 7.1 Simulate a rescue by hand for step 3: copy the template to a temp dir, `npm ci`, `git init` and commit, apply `states/step-2/` with `rsync --delete` (D6 excludes), install the step 1–3 manifest components renamed `ref-` → `dp-`, commit, then run `claude -p "/dp-review T1" --model opus` and confirm it writes a valid `review.md`. Verify with `cd dojo && npm run solutions:check -- --step 3 --states <that-sandbox-as-state>`
- [x] 7.2 Confirm that nothing was added at the repo root and that the snapshots hold no excluded folders. Verify with `git status --porcelain | grep -v '^?? dojo/solutions/\|^ M dojo/package' ; find dojo/solutions/states -name .git -o -name .claude -o -name node_modules`, which should both be empty
- [x] 7.3 Run `openspec validate add-reference-factory --strict` and verify it passes

## Workflow follow-up

- Archive the change once the user approves, so `openspec/specs/` holds `sdd-artifacts`,
  `reference-factory` and `rescue-snapshots` for `add-gates` to reference.
- `add-gates` should use `states/step-*` as its passing fixtures and may move `tools/lib.ts`
  parsers into `gates/lib/`.
- `add-dojo-conductor` implements rescue from `manifest.json` and `notes/step-N.md`.
