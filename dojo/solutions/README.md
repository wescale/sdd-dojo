# Reference factory and rescue snapshots (facilitator notes)

The known-good SDD factory (`ref-*` skills and agents) and the sandbox state at the end of each
workshop step. Rescue installs from here (design §5.4), and the gates use the states as passing
fixtures (§8.2). Participants never read this folder.

## Layout

```
solutions/
├── manifest.json                     step → components to install + snapshot to apply
├── skills/ ref-plan/ ref-implement/ ref-review/ ref-archive/ ref-auto/   (SKILL.md each)
├── agents/ ref-reviewer.md  ref-blindspot.md
├── overrides/step-5/skills/ref-plan/ the step-5 plan, which dispatches ref-blindspot
├── states/ step-1/ … step-6/         sandbox trees at the end of each step (6 = boss)
│   └── build-log.json                wall time, CLI version, turns and cost of each build
├── notes/ step-1.md … step-6.md      French "what the reference does differently", for rescue
└── tools/ build-states.ts  check-states.ts (+ check-states.test.ts, fixtures/)
                                      the parsers they use live in ../gates/lib/
```

`skills/ref-plan` is the version for steps 1–4. It never mentions blind spots, so a step-1
rescue does not spoil step 5. Only `ref-plan` changes between steps, so a single
`overrides/step-5/` tree is enough.

## Manifest

```json
{ "steps": { "5": {
  "components": [
    { "from": "agents/ref-blindspot.md", "to": ".claude/agents/ref-blindspot.md" },
    { "from": "overrides/step-5/skills/ref-plan", "to": ".claude/skills/ref-plan" }
  ],
  "state": "states/step-5"
} } }
```

`from` is relative to `solutions/` and `to` to the sandbox. Each step lists only what it adds, so
rescue for step N installs the components of steps 1 to N in order, and a later entry with the
same `to` replaces an earlier one. Then it applies `state`:
`rsync -a --delete --exclude .git --exclude .claude --exclude node_modules states/step-N/ sandbox/`,
and commits.

## Prefix rule

Components name each other only as `ref-<role>`, and the string `ref-` appears nowhere else.
Rescue renames with one substitution, `ref-` → `<prefix>-`, on paths and contents. The check
enforces this: every `ref-` must start a known component name (or the `ref-<phase>`
placeholder in `ref-auto`), no component is named without the prefix, and the `dp-` renamed
copy must resolve. For each step, the components installed up to that step must resolve each
other. The skills and agents also contain no Catalog knowledge (whole words such as
`currentVersion`, `release-notes`, `environments`, `deploys`, `limit`, `deployedAt`,
`not_found`; the full list is `FORBIDDEN` in `tools/check-states.ts`).

## Check

From `dojo/`, with no model involved:

```bash
npm run solutions:check                        # factory + every state
npm run solutions:check -- --factory-only      # skills, agents, manifest
npm run solutions:check -- --step 3            # factory + state 3
npm run solutions:check -- --step 2 --states /path/to/dir   # check any tree as state 2
npx vitest run solutions/tools                 # parser and factory-check unit tests
```

It copies the template to a temp dir, runs `npm ci` once, installs each state over it, and prints
one line per check: the `.sdd/` contract (sdd-artifacts spec), `npm test` on states 2, 3 and 6
(no skipped or todo test, and the template's `test` script), the hidden T1 suite on states 2–6,
and the T3 suite on state 6. A path a plan cites must exist in the tree the plan started from
(the template for T1, the previous state for T2 and T3), unless a task creates it, and a ticked
task's created path must exist. State 1 may differ from the template only in
`.sdd/changes/t1-*`, state 5 from state 4 only in `.sdd/changes/t2-*`, and state 4 from state 3
only by the T1 archive move and its domain spec. A pass with findings may lack a verdict for a
scenario that every later pass judges (the fix may add it). A review must end on a clean pass,
or after pass 3 for a change that is not archived yet. It exits 1 if any check fails.
Review commits cannot be checked because snapshots carry no `.git/`.

## Rebuild

Needs a local, logged-in `claude` CLI. Each step is a real Opus session, so rebuild rarely,
then run the check and read the diff of `states/` before committing.

```bash
npm run solutions:build -- --dry-run           # print the plan, touch nothing
npm run solutions:build                        # steps 1–6 from the pristine template
npm run solutions:build -- --from 3            # steps 3–6 from the committed states/step-2
npm run solutions:build -- --only 5            # step 5 alone, into $TMPDIR/sdd-dojo-build/confirm/step-5
npm run solutions:build -- --only 5 --write    # step 5 alone, replacing states/step-5
npm run solutions:build -- --read-skill        # fallback prompt, see below
```

The work dir starts from the template and replays each earlier step as one commit (its state,
then its components), so the plan commit the reviewer diffs from is there. `--only` leaves
`states/` and `build-log.json` alone and prints the `diff -r` command that compares its snapshot
with the committed one; add `--write` to replace it.

The work dir is `$TMPDIR/sdd-dojo-build/sandbox`, which is outside the repo so the authoring
`.claude/` and `openspec/` at the root stay out of the sessions. Session transcripts go to
`$TMPDIR/sdd-dojo-build/logs/step-N.jsonl`. Each step runs
`claude -p "/ref-<phase> <ticket>" --model opus --setting-sources project --permission-mode acceptEdits`
with an allowlist (`npm`, `npx`, `git`, `rg`, `grep`, plus `ls`, `mkdir`, `mv` and `date`,
which the skills need).

**Answering `[OPEN]` items.** After step 1 (plan T1) and step 6 (auto T3), the build pauses if
the proposal still has `[OPEN]` items or lines without a marker. It prints them and the proposal
path. Edit each line in that file into `- [DECIDED] <answer>`, answering from the ticket's
intent. The build polls the file, commits the answer and runs the step again: `/ref-plan T1`
updates the plan so `spec-delta.md` and `tasks.md` follow the answers, and `/ref-auto T3`
replans, then goes past its gate. The build log sums the turns and cost of every session of the
step. After step 5 an `[OPEN]` item is the expected output and is kept.

## Headless findings (CLI 2.1.304, 2.1.306 and 2.1.314, Opus)

- `claude -p "/ref-plan T1"` triggers the project skill: the init event lists `ref-plan`, and the
  change folder is created. The `--read-skill` fallback was not needed.
- `--setting-sources project` keeps the author's own plugins, hooks and user settings out. The
  init event still lists the CLI's bundled skills and the built-in `cc-plugin-*` plugins, which
  every participant session has as well.
- From inside a Claude Code session, the build strips the parent session's `CLAUDECODE`,
  `CLAUDE_PID` and `CLAUDE_CODE_*` variables so the child runs as an independent session.
- A subagent cannot dispatch subagents. So `ref-auto` runs implement and archive in subagents,
  and runs the plan (whose step-5 version dispatches `ref-blindspot`) and the review loop in its
  own context, where each pass still gets a fresh
  `ref-reviewer`.
- `states/build-log.json` keeps every build. The committed states come from the third full build
  (2026-10-30, CLI 2.1.314), made after the second review's fixes: steps 1–5 took 151–602 s and
  $0.20–0.83 each, and step 6 took 2590 s and $3.15 over its two sessions (57 turns); the whole
  build cost $6.12. Turns and cost now sum every session of a step. The `seconds` field counts
  from the start of the step, so it includes the time spent waiting for the author on an `[OPEN]`
  item.
- `[OPEN]` items in the committed build: T1 had two, answered by the author: unknown environment
  (404) wins over an invalid `limit` (400), and only the plain form of 1–50 is accepted (`03`,
  `+3`, `3.0`, ` 3` and an empty `limit` get 400). T2 has two, kept as the step-5 output:
  `GET /services/:id`, and the `release-notes` script. T3 had two, answered by the author: a
  date-only `to` is the end of that day (inclusive), and an unknown service (404) wins over an
  invalid date (400). The first build had 1 for T1, 5 for T2 and 6 for T3, all accepted as the
  planner's defaults, and the second decided T1's order with a wrong citation, which led to the
  stricter `[OPEN]` rule in `ref-plan`.
- Step 5 caught the `release-notes` landmine in every build (twice in a row in each of the first
  two, once in the third).
- The build reruns the plan after the answers, so they reach `spec-delta.md` and `tasks.md`: in
  the third build T3's date-only `to` scenario comes from the plan, and implement recorded no
  deviation for it (in the second build it had to add the scenario itself).
- `npx tsc --noEmit` used to fail on the pristine template (`scripts/release-notes.ts` uses
  top-level `await` without being a module), and both builds' step-2 implement added `export {};`
  to it as a deviation. The template's `tsconfig.json` now sets `"moduleDetection": "force"`, so
  the file stays untouched and the T2 landmine still works; the third build's step 2 left
  `scripts/` as the template has it.
