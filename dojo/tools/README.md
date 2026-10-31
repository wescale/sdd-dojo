# Dojo tool, step files and gate runner (authors)

The machinery every step shares (design §5, §8.1, the add-foundations change, and step 0 from
add-step-1-plan). Each later step change adds content files only; it does not change the code
described here.

```
dojo/
├── .claude/
│   ├── settings.json            Opus, statusline, SessionStart hook, allowlist, deny on solutions/
│   ├── skills/dojo/SKILL.md     the /dojo conductor: prints screens, asks menus, dispatches
│   ├── agents/dojo-gate.md      runs the gate script, judges on PASS, replies in JSON
│   ├── agents/dojo-tutor.md     answers questions from the sandbox files, never gives solutions
│   └── hooks/                   statusline.sh/.mjs, session-start.sh/.mjs
├── steps/NN-<name>.md           one file per step (format below); 00-setup.md is step 0
├── gates/NN.ts                  the step's checks; gates/run.ts runs any of them
├── gates/lib/                   parsers.ts, files.ts (walker, skips .mine/), types.ts
├── rubrics/NN.md                the judge's rubric
├── achievements.json            achievement list (data), predicates live in tools/scoring.ts
├── tools/                       dojo.ts (CLI) and its modules
├── evals/                       claude -p eval harness (see evals/README.md)
├── fixtures/demo/               the demo step 99, same layout as dojo/ (steps, gates, rubrics, solutions)
└── .dojo/                       gitignored: progress.json, screens-*.txt
```

## The tool

`npx tsx tools/dojo.ts <command>` (or `npm run dojo -- <command>`), from `dojo/`. A screen
command prints the screen's text, then, if it has a menu, a last line `§MENU {…}` holding
`{ question, options: [{ key, label, description, action }] }` as one line of JSON. Plain text
keeps the conductor's terminal short (Claude Code re-indents JSON output there). Other commands
print one line of JSON; errors print `{ error }` and exit 1. Add `--json` to any command for the
full `{ screen, text, menu }` object (tests, evals).

| Command | What it does |
|---|---|
| `init --prefix <p> [--content <root>] [--sandbox <path>] [--force]` | new journey on the first step of `<root>`, skipping setup (default `.`; sandbox default `../sandbox`, relative to `dojo/`). Authors and the demo only |
| `state` | the screen the participant left, with a « Bon retour » line; the welcome screen (step 0) before any journey |
| `screen brief\|menu\|improve\|progress\|current` | one screen; `menu` returns only the current menu |
| `screen setup-prefix\|big-picture\|how-it-works` | step 0's prefix question, then its two screens after gate 00 passes |
| `setup-plan [--prefix <p>] [--sandbox <path>]` | the tree and commands setup would run, creates nothing; an invalid prefix is an `{ error }` |
| `setup-apply --prefix <p> [--sandbox <path>]` | writes `progress.json` (step 0), copies the template without `node_modules`, `npm ci`, `git init` and commits as `<p>`, then runs gate 00. An existing sandbox is kept: only its missing parts are added |
| `setup-check` | re-runs gate 00 only (after a fix or installing skill-creator) |
| `progress` | the progression screen |
| `hint` | next hint (1, 2, 3, then 3 again), counted, no star change |
| `context` | `{ step, prefix, sandboxPath, contentRoot, lastGate?, mineDir? }`: the agents run it themselves |
| `save-gate-reply` | `dojo-gate` stores its JSON reply (stdin) in `.dojo/gate-reply.json` |
| `record-gate [--stdin]` | reads the saved reply (or stdin), re-runs the gate, records the result, deletes the saved reply |
| `validate-gate` | reads a reply on stdin, prints `{ ok }` or `{ ok: false, errors }` |
| `advance` | leaves a passed step (freezes it); after the last step, the end screen |
| `rescue-plan [step]` | what rescue would do, changes nothing |
| `rescue-apply [step]` | runs the rescue and records 🛟 ⭐ |
| `rescue-note [step] [--content <root>]` | the step's reference note as plain text |
| `screens [--content <root>]` | renders every screen into `.dojo/screens-<name>.txt` for review (`screens-step-<last>.txt` for `.`) |

Output is one line of JSON, so the conductor's terminal stays quiet. `DOJO_STATE_DIR` moves
`.dojo/` elsewhere (the tests and evals use it).

### Scoring rules

- Stars come from the gate reply, never from the agent: FAIL 0, PASS 1, quality 2, quality and a
  quoted own touch 3. A malformed reply, or a verdict that differs from a fresh runner run,
  drops the judge part and keeps the runner's verdict.
- The best stars are kept while the step is current. `advance` freezes it.
- Hints never change stars. A rescue sets the step to passed, rescued, one fixed star.
- The participant's belt is the belt of the last passed or rescued step (⚪ before any).
- Achievements: an entry `{ id, icon, title, description, when }` in `achievements.json`. `when`
  names a predicate of `PREDICATES` in `tools/scoring.ts`, with an optional `:arg`
  (`step-passed:4`). Generic ones: `first-pass`, `upgrade-to-3`, `no-help-all`, `all-passed`.
  Each is awarded once and shown on the screen that earned it.

### Rescue

`rescue-apply N`, in order: installs the manifest components of steps 1..N (`ref-` renamed to the
prefix in paths and contents, a later target replacing an earlier one), moves any differing
participant component to `.mine/step-N/`, moves every file the state replaces or deletes to
`.mine/step-N/` (outside `.git`, `.claude`, `node_modules`, `.mine`), copies the state in, adds
`.mine/` to `.git/info/exclude` and commits `dojo: rescue step N` as the prefix. The sync is done
in TypeScript because macOS `openrsync` ignores `--backup-dir` (design D6).

## Step 0: welcome and setup

With no journey, `/dojo` shows the welcome screen, then the prefix question (initials suggested
from `git config user.name`), then the setup plan: the tree and the exact commands, run only
after « Vas-y » (`setup-apply`). Gate 00 (`gates/00.ts`) checks the sandbox, its git commit,
`node_modules`, `npm test`, the prefix, the Opus pin and skill-creator (installed plugin in
`${CLAUDE_CONFIG_DIR:-~/.claude}/plugins/installed_plugins.json`, or a user skill). It is recorded
by `recordSetup`: no judge, no stars, no achievement, step 0 passed gives ⚪. After it passes, the
big-picture and how-it-works screens lead to step 1. The wording lives in `steps/00-setup.md`
(`kind: setup`, sections `Bienvenue`, `Installation`, `Vue d'ensemble`, `Comment ça marche`); the
tree and command list come from the setup plan in `tools/setup.ts`.

## Step file format

`steps/NN-<name>.md`, `NN` = the `step` field on two digits. A malformed file is an error naming
the file and every problem (`tools/content.test.ts` parses every step file of every content root).

~~~markdown
---
step: 1
title: Plan
belt: 🟡
minutes: 20
ticket: T1          # optional: fills {ticket}
skill: plan         # optional: the participant builds <prefix>-plan (the judge reads it)
bonus: true         # optional: not counted in « étape N/M » (the boss)
---

## Objectif
Call to action, then the "why". French.

## Contrat
- one line per gate check, shown as □ (French)

## Prompt
```text
The seed prompt, French, with {prefix} and {ticket}, ending with a « Mes ajouts : …… » line.
```

## À faire
① … ② … (the prompt box is inserted before the line starting with ③) ③ … ④ … ⑤ …

## Indices
### Indice 1
### Indice 2
### Indice 3
~~~

`{prefix}` and `{ticket}` are filled everywhere. Backticks are dropped on screen, except in the
prompt, which is shown flush left between two rules so it can be copied as is.

## Rubric format

`rubrics/NN.md` with `## Qualité` (yes/no questions; ⭐⭐ when all are yes) and `## Touche perso`
(what counts as an own rule, and what does not). The judge also reads the step's `## Prompt` and
`## Contrat`: a rule taken from them is never a touch.

## Gate modules and the runner

`gates/NN.ts` exports `gate({ sandbox, prefix }): Check[]` (sync or async), with
`Check = { id, ok, msg }` and `msg` in French. It inspects the sandbox and never runs the
participant's skill. Use `walk` from `gates/lib/files.ts` so `.mine/` is skipped.

```bash
npm run gate -- <step> <sandbox> <prefix> [--content <root>]
```

prints `{ step, verdict, checks }` and exits 0 (PASS), 1 (FAIL), or prints `{ error }` and exits
2 (no module, a thrown check, no sandbox).

## The demo step

`fixtures/demo/` holds step 99, « Note »: build `<p>-note`, which reads `backlog/<id>.md` and
writes `.sdd/notes/<id>.md`. The seed asks for a short summary, and the contract adds the ticket's
line 1 as the note's line 1 and a `## Risques` section with at least two items, so a seed-only
skill fails. The real step list never shows it. To play it:

```bash
cd dojo
npm run dojo -- init --content fixtures/demo --prefix dp
npm run dojo -- state
```

then `claude` in `dojo/` and `/dojo`. `init` skips setup, so create the sandbox yourself first
(`../sandbox`: a copy of `sandbox-template/` with its own `git init`), or run setup once on the
real steps and then `init --content fixtures/demo --prefix dp --force`. Review every screen at once
with `npm run dojo -- screens --content fixtures/demo` (`.dojo/screens-demo.txt`).
