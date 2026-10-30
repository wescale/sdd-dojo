# Design

## Context

See proposal.md for the motivation. Current state:

- `dojo/solutions/tools/check-states.ts` defines "passing" for each reference state, using
  `lib.ts` (frontmatter, `Needs your call`, spec-delta, tasks, cited paths, review parsing) and
  `applyState` (rsync of a snapshot over a sandbox). Its messages are English and aimed at the
  author.
- `dojo/solutions/manifest.json` lists the components rescue installs per step, and the
  `ref-` → `<p>-` rename rule is enforced by the checker.
- `build-states.ts` already runs `claude -p` headlessly in a temp sandbox outside the repo
  (decision D7 of add-reference-factory), because the repo root holds authoring `.claude/`
  skills that would leak into a session started inside it.
- No `dojo/.claude/`, `steps/`, `rubrics/`, `gates/NN.ts` or `.dojo/` exist yet.

## Goals / Non-Goals

**Goals:**
- Each step change adds files only (`steps/NN-*.md`, `gates/NN.ts`, `rubrics/NN.md`,
  `evals/steps/NN.ts`, achievement entries) and needs no change to the conductor, the tool or
  the harness.
- Everything that decides a participant-visible outcome (verdict, stars, belts, achievements,
  screen text, rescue file operations) is deterministic code with unit tests. The model only
  converses, dispatches agents, and judges quality and own touch.
- A small context footprint in the dojo session: screens arrive as ready text and file reading
  happens in subagents (§5.1).

**Non-Goals:**
- Real step content, the setup operation and the welcome screens (add-step-1-plan).
- Driving the interactive menus from `claude -p` (§14: the play-through covers them).
- The leaderboard (§12).

## Decisions

### D1. A deterministic tool behind a thin conductor

`dojo/tools/dojo.ts` is a CLI with subcommands: `state`, `screen [name]`, `record-gate`,
`hint`, `advance`, `rescue-plan`, `rescue-apply`, `progress`, plus `init` for tests and
authoring. Every subcommand that leads to a screen prints JSON
`{ text, menu?: { question, options: [{ key, label, action }] } }`. The `/dojo` skill prints
`text` verbatim, turns `menu` into one `AskUserQuestion`, and maps the chosen `action` to the
next tool call or agent dispatch.

*Why:* screens must be identical for every participant and testable from fixtures (§14). Stars
and achievements must not drift with the model. It also keeps the skill short, so it survives
90 minutes of context.
*Alternative:* the skill reads the step files and computes state itself. That is simpler to
write, but it is untestable without a model, and the screens vary from run to run.

### D2. Step file format

`steps/NN-<name>.md` has frontmatter (`step`, `title`, `belt`, `minutes`, `ticket?`,
`skill?`) and fixed `##` sections in French: `Objectif` (call to action plus the "why"),
`Contrat` (one `- ` line per gate check, shown as □), `Prompt` (the seed, a fenced block, French),
`À faire` (the ①–⑤ loop with `{prefix}`/`{ticket}` placeholders), and `Indices` (exactly three
`### Indice N` subsections). The tool validates the format and fails loudly on a malformed file,
which a unit test runs over every step file.
`rubrics/NN.md` has `## Qualité` (criteria for ⭐⭐) and `## Touche perso` (what counts as own
touch). The judge also receives the step's `Prompt` and `Contrat`, because own touch means
neither of them (§5.5).

### D3. Gate modules and the runner

`gates/NN.ts` exports `gate(ctx: { sandbox, prefix }): Check[]`, where
`Check = { id, ok, msg }`. Gate messages are in French, for participants. `gates/run.ts` resolves
the module (from `--content <root>`, default `dojo/`), runs it, and prints
`{ step, verdict: "PASS" | "FAIL", checks }`. It exits 0 on PASS, 1 on FAIL and 2 on an error
(no module, a thrown check), with the error in `{ error }`. The pure parsers move from
`solutions/tools/lib.ts` to `gates/lib/` unchanged: they return data, not messages. `checkPlan`
and the other English-message checks stay in `check-states.ts`; step changes may extract more
as they need it.
*Why one runner:* the agent, the evals and the unit tests all call the same entry point.

### D4. dojo-gate agent and the stars split

`dojo-gate` (`model: opus`, tools: Bash, Read, Grep, Glob) receives
`{ step, prefix, sandboxPath, contentRoot }`. It runs the runner and, on FAIL, returns at once
with the checks and a coaching tip drawn from the failed checks. On PASS it reads the rubric,
the step's seed and contract, the participant's skill and the artifacts, and returns
`{ verdict, checks, judge: { quality: bool, touch: string | null, good[], missing[], tip } }`,
where `touch` quotes the participant's own rule. **The agent never states stars**:
`record-gate` computes them (FAIL = 0, PASS = 1, + quality = 2, + touch with quality = 3) and
validates the JSON shape. A malformed reply, or a `verdict` that differs from a fresh run of the
script, is rejected. The script result wins, and the judge part is dropped with a note
(⭐ recorded, re-gating allowed).

### D5. progress.json and scoring

The file lives at `dojo/.dojo/progress.json` and follows the §5.6 shape plus `version`,
`contentRoot` (default `"."`, the demo uses `fixtures/demo`) and `lastGate` (so the result screen
re-renders after `/clear`). Writes are atomic (temp file + rename). Rules:
- best stars are kept while the step is current. After `advance`, earlier steps are frozen
  and the gate is only offered on the current step;
- `attempts` +1 for each recorded gate, `hints` +1 for each hint served (levels 1→2→3, then 3
  again);
- a rescue sets `rescued: true`, `stars: 1`, `status: "passed"`, fixed, so any later gate on
  that step is not offered;
- a step's belt (frontmatter) is earned on its first pass or rescue;
- achievements: `achievements.json` entries `{ id, icon, title, description, when }`, where
  `when` names a predicate implemented in the tool (`first-pass`, `upgrade-to-3`,
  `no-help-all`, `all-passed`). Step changes add entries and, when needed, predicates (for
  example `step-passed:4`). An achievement is awarded once and announced on the result screen.

### D6. Rescue as a tool operation

`rescue-plan <step>` prints the tree and the exact commands. `rescue-apply <step>` runs only
after the conductor's confirmation, in this order:
1. for every component of steps 1..N in the manifest: rename `ref-` → `<p>-` in paths and
   contents, move an existing participant file or folder at the target to
   `.mine/step-N/<path>`, then install the component;
2. rsync the state with `--delete`, `--backup` and `--backup-dir=.mine/step-N`, excluding
   `.git`, `.claude`, `node_modules` and `.mine`, so every overwritten or deleted file is
   preserved;
3. add `.mine/` to the sandbox's `.git/info/exclude` (no tracked change) and commit
   `dojo: rescue step N` (prefix as committer name);
4. record the step as 🛟 ⭐.

The conductor then shows `solutions/notes/step-N.md` (read through the tool) and offers
`dojo-tutor` to compare `.mine/step-N/` with the installed reference.
*Why `.mine/` at the sandbox root and not `*.mine/` next to the file:* a `.claude/skills/x.mine/`
folder would still be loaded as a skill with a duplicate name. Gates must ignore `.mine/`: the
gate lib's file walker excludes it.

*Amended (task 4.1):* step 2 is done in TypeScript, not with rsync. macOS ships `openrsync`,
which accepts `--backup-dir` but silently ignores it, and with `--backup` it also skips the
deletions. The tool compares the state with the sandbox file by file (the same exclusions), moves
every file it will replace or delete to `.mine/step-N/`, then copies the state files in. The
result is the same as the rsync line, and the plan screen lists exactly those files. A component
the sandbox already holds unchanged (an earlier rescue) is not set aside again.

### D7. Permissions and the tutor

`dojo/.claude/settings.json` allows `Bash(npx tsx tools/dojo.ts:*)` and
`Bash(npx tsx gates/run.ts:*)`. It denies `Read`, `Grep` and `Glob` on `./solutions/**` and
`./gates/acceptance/**`, so neither the conductor nor the tutor can read solutions, and only
the tool touches them. `dojo-tutor` (`model: opus`, tools: Read, Grep, Glob) answers from the
sandbox, never writes code or skill text for the participant, and returns at most about 15
lines. Concept questions stay inline (§5.1).

*Checked on CLI 2.1.314 (task 1.3):* the deny rules are written `Read(/solutions/**)` and
`Read(/gates/acceptance/**)` (a leading `/` anchors the path to the project folder). A `Read`
deny rule also blocks Bash reads (`cat`, `grep -r`, `ls`) of that folder, and it binds
subagents too: a `general-purpose` subagent got the same denial. This CLI has no separate
Grep/Glob tools (search runs through Bash), so one `Read` rule per folder covers every path. A
heredoc (`npx tsx tools/dojo.ts record-gate <<'EOF' … EOF`) or a pipe into an allowed command
matches the `Bash(npx tsx tools/dojo.ts *)` rule and runs without a prompt. Because there is no Grep/Glob
tool, `dojo-tutor` also gets Bash, limited by its prompt to read-only commands (`ls`, `find`,
`grep`, `diff`, `git log`): the deny rules still apply to those reads, and any write would prompt
the participant.

*Amended (author feedback):* `dojo-gate` saves its JSON reply with `save-gate-reply`, and the
conductor runs `record-gate` with no input. The reply no longer travels through a visible heredoc
in the dojo session. A deny rule cannot stop edits in `../sandbox`: `Edit(/../sandbox/**)`,
`Edit(../sandbox/**)` and `Edit(**/sandbox/**)` all failed to block an edit on CLI 2.1.314. The
conductor and both agents therefore carry an explicit rule never to edit the sandbox or offer to
fix the participant's work.

### D8. Statusline and SessionStart hook

`hooks/statusline.sh` runs `node hooks/statusline.mjs` (plain ESM, no tsx, to keep the start-up
fast). It reads the JSON on stdin and `progress.json`, and prints
`🥋 dp │ 🟠 Implement 2/5 │ ⭐ 6 │ 🏆 2`, appending `⚠ modèle ≠ Opus` when the model id does not
contain `opus`. With no progress, it prints `🥋 tape /dojo pour commencer`. The SessionStart hook
prints one line of context: either "type /dojo" or "the participant is at step N, screen X;
type /dojo to resume". Key names are checked against current docs at implementation time
(§13).

*Checked (task 1.3):* `"statusLine": { "type": "command", "command": "…" }`. The command gets JSON
on stdin with `model.id`, `model.display_name` and `workspace.project_dir`. Its working directory
is not documented, so the scripts resolve paths from their own location. SessionStart is
`"hooks": { "SessionStart": [{ "hooks": [{ "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/session-start.sh" }] }] }`,
and plain stdout is added to the session as context. `additionalDirectories` sits under
`permissions` and grants file access only: the sandbox's own `.claude/` is not loaded into the
dojo session. The top-level `"model": "opus"` and the agents' `model: opus` are both valid.

### D9. Demo fixture

`dojo/fixtures/demo/` mirrors the content layout (`steps/99-demo.md`, `gates/99.ts`,
`rubrics/99.md`, `manifest.json`, `solutions/` with one reference skill and one state). The demo
step: build `<p>-note`, which reads `backlog/<id>.md` and writes `.sdd/notes/<id>.md`. The seed
asks for a summary. The contract adds a `## Risques` heading with ≥ 2 items and the ticket title
on line 1, which the seed does not mention, so a seed-only skill fails. It is cheap enough for
the evals to run in minutes. The author plays it with
`npm run dojo -- init --content fixtures/demo --prefix dp`.

### D10. Eval harness

`dojo/evals/run.ts --step <n> [--content <root>] [--only participants|judge|broken]`, with
per-step input in `evals/steps/NN.ts`: `{ base, ticket, ownRule, broken: Mutation[] }`.
- **Participants**: for each level, copy `base` (the template or a state) into a temp sandbox
  outside the repo, `git init`, then run `claude -p` (Opus) to build the skill from the brief's
  seed prompt plus the level's additions (none, the contract lines, the contract lines plus
  `ownRule`). The build prompt allows skill-creator but tells it not to ask questions. A second
  `claude -p` run invokes the skill on the ticket, and then the gate (D11). Expected results:
  FAIL, ≥ ⭐ (⭐⭐ reported), ⭐⭐⭐.
  *Amended (task 6.3):* a headless session may not write under `.claude/`. `acceptEdits` does
  not cover that folder, explicit allow rules do not lift the protection, and `bypassPermissions`
  was ruled out. The build prompt therefore asks for the skill folder in
  `skill-draft/<p>-<skill>/`, and the harness (plain Node) moves it into `.claude/skills/` before
  the run step. Only the drafting location differs from a real participant, who approves the
  write prompt; the brief → skill → run → gate path is the same.
- **Judge 3×**: the contract-level sandbox is gated 3 times. All stars must be equal.
- **Broken**: each mutation (a function over a copy of the state) must make the runner FAIL
  with the named check id. No model is involved, so it also runs in vitest.
- The report goes to `evals/reports/<step>-<timestamp>.json` (gitignored) plus a table, and the
  harness exits 1 when any expectation fails.

### D11. Running the judge headlessly

Evals call `claude -p` from `dojo/` with a prompt that dispatches the `dojo-gate` agent and
prints its JSON. This exercises the shipped agent definition and permissions. It is then fed
through the same `record-gate` validation as the conductor.

*Amended (task 1.3):* evals use `claude --agent` instead. In a prompt, the model picks which
agent to dispatch, so the choice is not deterministic. `claude -p '<input JSON>' --agent dojo-gate
--add-dir <sandbox> --output-format json`, run from `dojo/`, runs the session as the shipped agent,
with its prompt, tools, model and the dojo permissions. It returned the expected JSON on the demo
state in about 20 s. `--add-dir` is needed because eval sandboxes live outside `../sandbox`.

## Risks / Trade-offs

- [skill-creator may be missing or interactive under `claude -p`] → the build prompt says
  "use skill-creator if available, otherwise write the skill directly, and ask no questions".
  The report records which path was used.
- [Permission deny rules may not apply to subagents, or the heredoc form of `record-gate` may
  not match the allowlist] → verify early (task 1.x). If deny rules fail, the tutor gets the rule
  in its prompt instead, and the leak risk is accepted (§12: no anti-cheating).
- [Judge non-determinism breaks the 3× agreement] → the rubrics ask yes/no questions with
  quoted evidence, and the agent has `model: opus`. Disagreement is reported, never retried
  silently.
- [Moving `lib.ts` breaks the reference checker] → the move is done first, guarded by
  `npx vitest run solutions/tools` and `npm run solutions:check`.
- [Statusline start-up cost] → plain node, no tsx, no imports beyond `fs`.
- [Evals cost Opus time] → the demo step is tiny. Broken-copy evals need no model.

## Migration Plan

Additive, except for the `lib.ts` move. Rollback = revert the commit. `dojo/.dojo/` is
gitignored, so no participant data exists yet.

## Open Questions

- None left: the key names and the headless entry point were checked in task 1.3 (D7, D8, D11).
