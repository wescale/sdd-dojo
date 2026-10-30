# Design

## Context

Change 1 shipped the Catalog template, the backlog, and the hidden T1/T3 suites
(`dojo/gates/acceptance/`, run with `SANDBOX_PATH=<dir> npm run acceptance -- t1`). Nothing exists
yet under `dojo/solutions/`. Design §4 sketches a flat layout (`skills/`, `agents/`,
`states/step-1/ … step-5/`). §5.4 says what rescue does with it, and §8.2 lists the checks each
state must pass. This design settles what §4 leaves open: how to version a component that changes
between steps, what a snapshot is on disk, how snapshots are produced on Opus without hand
editing, and how we check them before any gate exists. Requirements are in
`specs/sdd-artifacts`, `specs/reference-factory` and `specs/rescue-snapshots`.

## Goals / Non-Goals

**Goals:**
- A reference factory a participant could have written with skill-creator in the time box:
  short, readable skills (aim for under ~80 lines each) that meet the contract and show one or
  two good habits, nothing more.
- Snapshots that come from real runs, can be regenerated with one command, and are checked by a
  fast, model-free script.

**Non-Goals:**
- Gate scripts, rubrics, judge prompts (`add-gates`). The check script here covers only what is
  needed to trust the snapshots, and `add-gates` may replace it with real gate runs.
- Runtime prefix renaming, moving files to `*.mine/`, progress bookkeeping (`add-dojo-conductor`).
- Byte-for-byte reproducible snapshots: regenerating them gives different but equally valid
  states.

## Decisions

### D1. Flat layout from §4, plus per-step overrides
```
dojo/solutions/
├── manifest.json                      step → components to install + snapshot path
├── skills/ ref-plan/ ref-implement/ ref-review/ ref-archive/ ref-auto/
├── agents/ ref-reviewer.md  ref-blindspot.md
├── overrides/step-5/skills/ref-plan/  the step-5 plan (dispatches ref-blindspot)
├── states/ step-1/ … step-6/          sandbox trees (6 = boss)
├── notes/ step-1.md … step-6.md       French rescue explanations
└── tools/ build-states.ts  check-states.ts  lib.ts
```
`skills/ref-plan` is the step 1–4 version. Only `ref-plan` changes between steps today, so one
`overrides/step-5/` tree is enough. Manifest entries map a source path to a sandbox target, for
example `{ "from": "overrides/step-5/skills/ref-plan", "to": ".claude/skills/ref-plan" }`.
- *Alternative:* one cumulative factory folder per step. Rejected: six near-identical copies of
  every skill, which will drift apart.
- *Alternative:* a single `ref-plan` that dispatches the blindspot agent "if present". Rejected:
  the step-1 rescue skill would then hint at blind spots and spoil step 5's reveal (§7).

Step 6 (boss) also has no state of its own in §4. It is added because the boss gate needs a
passing fixture and change 1's follow-up asks for the boss state to pass the T3 suite.

### D2. Prefix convention: literal `ref-`, nothing else
Components refer to each other by `ref-<role>` (skill names, agent names, `.claude/...` paths).
Rescue renames with one global `ref-` → `<p>-` substitution on paths and contents. The check
script enforces this: it renames a copy to `dp-` and verifies every `dp-*` name mentioned inside
a file exists, and that no `ref-` substring remains. The skill text avoids words that contain
`ref-` (e.g. "pre-ref-").

### D3. The `[OPEN]` / `[DECIDED]` markers are the only plan → implement handshake
`ref-plan` writes questions as `[OPEN]` under `## Needs your call`. The author answers by
editing the line into `[DECIDED] <answer>`. `ref-implement` and `ref-auto` look for `[OPEN]` and
stop. This is the smallest convention that makes "blocks on OPEN items" (§8.2 step 2) a text
check, and it matches what the step-5 gate looks for (`Needs your call` mentions
`release-notes`).

### D4. Every phase starts from disk
- `ref-review` dispatches `ref-reviewer` with only the change folder path. The reviewer reads
  the ticket, `proposal.md`, `spec-delta.md`, `tasks.md`, `notes.md`, `.sdd/specs/` and the diff
  since the change began (`git log` on the
  change folder gives the base commit). It returns per-scenario verdicts and findings. `ref-review`
  writes `review.md`, applies fixes, commits, and dispatches a new reviewer for the next pass
  (max 3).
- `ref-auto` runs implement and archive each in a general-purpose subagent whose prompt is
  "Read `.claude/skills/ref-<phase>/SKILL.md` and follow it for `<id>`." Reading the file works
  whether or not subagents can invoke skills, and survives the prefix rename. Plan and the review
  loop are the exceptions: a subagent cannot dispatch subagents, and at step 6 the installed
  `ref-plan` is the step-5 version that dispatches `ref-blindspot`. So `ref-auto` follows
  `ref-plan` and `ref-review` in its own context. The plan is the first phase, so that context is
  still empty, and `ref-review` still dispatches a fresh `ref-reviewer` for every pass.
- The reviewer agent only has read tools, plus Bash, which its instructions limit to
  `git log/diff/show` and `npm test`: it judges, it does not fix.

### D5. Blindspot agent: ask the surprise question, demand evidence
`ref-blindspot` gets the ticket and the planned change. Its single job is "what would surprise
someone implementing this?": it greps for every identifier the change touches across the whole
repo (scripts, configs, docs, not only `src/` and `tests/`), checks whether each hit is covered
by a test, and returns `path:line — symbol — why it matters — covered by a test? yes/no`. The
step-5 `ref-plan` dispatches it after exploring the code and turns every uncovered consumer into
an `[OPEN]` question. That question is about migrating the consumer or keeping both fields
during a transition, which is the expected outcome from §6.

### D6. Snapshots are full trees without `.git/`, `.claude/`, `node_modules/`
A state is copied with `rsync -a --exclude .git --exclude .claude --exclude node_modules`.
Rescue applies it with `rsync --delete` (same excludes) and commits. Full trees make a step's
state readable and diffable against the previous one (`diff -r states/step-2 states/step-3`).
They cost about 100 KB each.
- *Alternative:* patches against the previous step. Rejected: they are brittle (one failed hunk
  breaks the whole chain) and hard to read, and `git apply` silently skips files when run inside
  another repo (documented in change 1's acceptance README).

### D7. Build script: headless Opus runs in an isolated temp sandbox
`npm run solutions:build [-- --from <n>]` in `dojo/`:
1. creates a work dir **outside the repo** (`$TMPDIR/sdd-dojo-build/sandbox`). Under the repo,
   the authoring `.claude/` and `openspec/` at the root would leak into the sessions. It then
   copies the template (or `states/step-<from-1>`), runs `npm ci`, `git init` and an initial
   commit, and installs the manifest components cumulatively up to the step;
2. per step, runs `claude -p "<prompt>" --model opus` in the work dir with project settings
   only (`--setting-sources project`, so the author's global plugins and hooks stay out),
   `--permission-mode acceptEdits` and an allowlist for `npm`, `npx`, `git`, `rg`, `grep`;
3. step prompts: 1 `/ref-plan T1`; 2 `/ref-implement T1`; 3 `/ref-review T1`; 4 `/ref-archive
   T1`; 5 `/ref-plan T2` with the step-5 override installed; 6 `/ref-auto T3`;
4. after steps 1 and 6, stops if `[OPEN]` items remain, prints them, and waits for the author to
   edit them into `[DECIDED]` in the work dir before going on. After step 5 an `[OPEN]` item is
   the expected output and is kept;
5. snapshots the tree into `states/step-<n>/` and appends wall time and CLI version to
   `states/build-log.json`, which gives the dry-run (§11) its first timing data.

Step 5a (planning T2 with the step-1 plan) is not snapshotted. The participant does it
themselves, and rescue for step 5 jumps to the 5b result.

### D8. Check script: model-free, one line per check
`npm run solutions:check` in `dojo/`, for each state: copies it over a temp copy of the template
with `npm ci`, then runs the file-contract checks from `specs/rescue-snapshots`. Those are the
`.sdd/` layout, headings and markers, checkboxes with backticked commands, cited paths that exist,
and review verdicts per scenario title. It also runs `npm test` on states 2, 3 and 6, the T1 suite
on states 2–6, the T3 suite on state 6, plus the prefix-substitution and "no Catalog knowledge"
checks on the factory files. Parsing helpers live in `tools/lib.ts`. `add-gates` can move them
to `gates/lib/` when it needs them.

## Risks / Trade-offs

- [Opus output varies between builds] → snapshots are committed once and checked. Rebuilding is
  an explicit author action, followed by `solutions:check` and a read-through of the diff.
- [Slash-invoked skills or `--setting-sources` behave differently in `-p` mode on the installed
  CLI] → verify on the first step. If a skill does not trigger, the fallback prompt is "Read
  `.claude/skills/ref-<phase>/SKILL.md` and follow it for <id>", the same mechanism as D4.
- [The step-1 `ref-plan` already catches the T2 landmine] → expected and acceptable (§7). Step
  5a is not snapshotted, so nothing depends on the miss.
- [The step-5 plan misses the landmine] → this blocks the change. We iterate on
  `ref-blindspot` until the step-5 check passes on two consecutive builds.
- [`ref-auto` stops on an `[OPEN]` item for T3] → T3 points to archived conventions, so a good
  plan should settle them from `.sdd/specs/`. If it asks anyway, the author answers it during the
  build (D7.4) and the answer is recorded as `[DECIDED]`.
- [Reference skills look too polished next to a 20-minute participant skill] → length budget,
  and each `notes/step-N.md` names the one or two habits worth copying.
- [Build cost and time] → about six Opus sessions, several minutes each, run rarely. `--from <n>`
  resumes after a failure without redoing earlier steps.
