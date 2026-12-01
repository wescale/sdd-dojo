# Dojo tool, step files and gate runner (authors)

The machinery every step shares (the add-foundations change, step 0 from
add-step-1-plan, and the band from add-dojo-band). Each later step change adds content files only; it does not change the code
described here.

```
dojo/
├── .claude/
│   ├── settings.json            Opus, statusline, SessionStart hook, allowlist, deny on solutions/
│   ├── skills/dojo/SKILL.md     the /dojo conductor: refreshes the band, runs /dojo gate and /dojo compare,
│   │                            and the facilitator's /dojo check and /dojo doctor
│   ├── skills/dojo-band/        the band mod: draws .dojo/panel.json above the prompt (see « The band »)
│   ├── agents/dojo-gate.md      runs the gate script, judges on PASS, replies in JSON
│   ├── agents/dojo-tutor.md     answers questions from the sandbox files, never gives solutions
│   ├── agents/dojo-facilitator.md  /dojo check (progression vs. gate runs and git) and /dojo doctor
│   │                            (why stuck, how to unblock): read-only, answers the facilitator in the chat
│   └── hooks/                   statusline.sh/.mjs, session-start.sh/.mjs
├── CLAUDE.md                    always-on rules: band shows screens, sandbox untouched, questions, solution policy
├── steps/NN-<name>.md           one file per step (format below); 00-setup.md is step 0
├── gates/NN.ts                  the step's checks; gates/run.ts runs any of them
├── gates/lib/                   parsers.ts, files.ts (walker, skips .mine/), types.ts
├── rubrics/NN.md                the judge's rubric
├── achievements.json            achievement list (data), predicates live in tools/scoring.ts
├── tools/                       dojo.ts (CLI) and its modules; panel.ts builds the band's panels
├── fixtures/demo/               the demo step 99, same layout as dojo/ (steps, gates, rubrics, solutions)
└── .dojo/                       gitignored: progress.json, panel.json, prompts/step-N.txt, screens-*.txt, panels-*.txt
```

## The tool

`npx tsx tools/dojo.ts <command>` (or `npm run dojo -- <command>`), from `dojo/`. A screen
command prints the screen's text, then, if it has a menu, a last line `§MENU {…}` holding
`{ question, options: [{ key, label, description, action }] }` as one line of JSON. Plain text
keeps the conductor's terminal short (Claude Code re-indents JSON output there). Other commands
print one line of JSON; errors print `{ error }` and exit 1. Add `--json` to any command for the
full `{ screen, text, menu, panel }` object (tests).

Every command that returns a screen also writes its panel to `.dojo/panel.json` (temp file, then
rename), and a panel with a prompt writes it to `.dojo/prompts/step-N.txt`, prefix filled in. A
refused command (`{ error }` from a `DojoError`, such as an invalid prefix) keeps the panel shown
and adds the reason as its `note`. The text screens and the `§MENU` line are kept for the gallery
and the tests; the conductor no longer prints them.

| Command | What it does |
|---|---|
| `init --prefix <p> [--content <root>] [--sandbox <path>] [--force]` | new journey on the first step of `<root>`, skipping setup (default `.`; sandbox default `../sandbox`, relative to `dojo/`). Authors and the demo only |
| `state` | the screen the participant left, with a « Bon retour » line; the welcome screen (step 0) before any journey |
| `panel` | `state`, written as the band's panel; prints one line. The band runs it at session start, `/dojo` too |
| `reset [--yes]` | (`npm run reset`) without `--yes`, lists what it would empty; with it, empties the journey's sandbox (only if it holds `backlog/T1.md` and is outside `dojo/`) keeping or recreating its `.gitkeep`, and empties `.dojo/`, both folders staying in place, then writes the welcome panel |
| `screen brief\|menu\|improve\|progress\|current` | one screen; `menu` returns only the current menu |
| `screen setup-prefix\|intro-sdd\|intro-skills\|intro-skill-creator\|big-picture\|app-overview\|how-it-works` | step 0's prefix question, then its screens after gate 00 passes (⏭ Passer l'intro runs `screen big-picture`) |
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
| `screens [--content <root>]` | renders every screen into `.dojo/screens-<name>.txt` for review (`screens-step-<last>.txt` for `.`), and every panel, drawn as the band does with all tabs, buttons and heights, into `.dojo/panels-<name>.txt` |

Output is one line of JSON, so the conductor's terminal stays quiet. `DOJO_STATE_DIR` moves
`.dojo/` elsewhere (the tests use it).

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

## The band

`tools/panel.ts` turns each screen into a `Panel` (design D1): `title` (in the band's top rule),
`tabs` (🧭 Déroulement, 📖 Brief, 📊 Progression: arrays of lines, a line a string or `{ text, tone }`),
`buttons` (`{ label, hotkey, run }`), an optional `input` (the prefix field), `prompt`
(`{ text, file }`, for 📋 Copier and the 📋 Prompt view), `note` and `status` (the statusline's
text). `buttonOf` maps a menu option: tool actions to `{ tool: argv }` (run by the mod with no
model turn), `gate` and `compare` to `{ conductor }` (`/dojo gate`, `/dojo compare`), copy and
show-prompt to `{ local }`. There is no pause button: the participant just stops, and `/dojo` or
a new session shows the screen as left. Lines are at most 70 columns (`tools/panel.test.ts`); heights
are not limited, the band scrolls.

The mod (`.claude/skills/dojo-band/`, loaded with any `claude` session started in `dojo/`) is a
thin view (design D2): at session start it runs `tools/dojo.ts panel`, then draws
`.dojo/panel.json`; it re-reads the file after each action it ran and when a model turn ends. It
shows one line instead when `tools/dojo.ts` or `node_modules` is missing, or the panel is
unreadable. Its types (`types/index.d.ts`) mirror `Panel`: keep the two in step. Its tests
(`hooks/band.test.tsx`) use fixtures written by `tools/panel.test.ts` from the real panels.

```bash
npm run band:check   # claude plugin validate, type-check, claude plugin test
```

## Step 0: welcome and setup

With no journey, the band shows the welcome panel, then the prefix question (initials suggested
from `git config user.name`), then the setup plan: the tree and the exact commands, run only
after « Vas-y » (`setup-apply`). Gate 00 (`gates/00.ts`) checks the sandbox, its git commit,
`node_modules`, `npm test`, the prefix, the guard, the Opus pin and skill-creator (installed plugin in
`${CLAUDE_CONFIG_DIR:-~/.claude}/plugins/installed_plugins.json`, or a user skill). It is recorded
by `recordSetup`: no judge, no stars, no achievement, step 0 passed gives ⚪. After it passes, three intro
screens (intro-sdd, intro-skills, intro-skill-creator: the deck's ideas, band text only; ⏭ Passer
l'intro on the first goes straight on), then the big-picture, app-overview (the Catalog app and the three tickets, skippable) and how-it-works
screens lead to step 1. The wording lives in `steps/00-setup.md` (`kind: setup`, sections
`Bienvenue`, `Installation`, `Vue d'ensemble`, `Comment ça marche`, the long versions, and
`## Bandeau` with the band's short `### Bienvenue`, `### Vue d'ensemble`, `### Comment ça
marche`, and `### L'app et les tickets`, `### Pourquoi le SDD`, `### Tes skills` and
`### skill-creator`, the only version of those); the tree and command list come from the setup
plan in `tools/setup.ts`.

### The sandbox guard

A session in the sandbox must not read `dojo/` (steps, rubrics, gates, solutions): in the first
play-through it did, and earned ⭐⭐⭐ from the rubric. The template's `.claude/settings.json` sets
`permissions.blockReadsOutsideWorkingDirectories`, its `.claude/CLAUDE.md` says to work only in the
folder, and setup writes `.claude/settings.local.json` (kept out of git through `.git/info/exclude`,
since it holds this machine's path): `Read`/`Edit` deny rules on `dojo/`, and the Bash sandbox with
`filesystem.denyRead` on `dojo/`, so `cat`, `grep -r` or a script cannot read it either. Gate 00's
`guard` check fails without it. The Bash sandbox also sets `network.allowLocalBinding`: the tests
(supertest) listen on 127.0.0.1, and without it Claude reruns each test command outside the
sandbox, with a permission prompt every time. It is a comfort, not a protection, so the `guard`
check does not ask for it.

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
bonus: true         # optional: not counted in « étape N/M », never checked: no Contrat needed,
                    # no gate or rescue, menu 🏁 / 🤔 / 📜, off the score card and the belt
---

## Objectif
Call to action, then the "why". French.

## Contrat
- one line per gate check, shown as □ (French)

## Prompt
```text
The seed prompt, French, with {prefix} and {ticket}, ending with a « <Mes ajouts : remplace cette ligne par le contrat et ta touche perso> » line.
```

## À faire
① … ② … (the prompt box is inserted before the line starting with ③) ③ … ④ … ⑤ …

## Indices
### Indice 1
### Indice 2
### Indice 3

## Bandeau
### Déroulement
① … ⑤ …  (the band's short loop, lines of at most 70 columns; the question line is added)
### Brief
Objectif : one line.
- the contract as short lines, at most 70 columns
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

then `claude` in `dojo/`: the band shows the demo brief. `init` skips setup, so create the sandbox yourself first
(`../sandbox`: a copy of `sandbox-template/` with its own `git init`), or run setup once on the
real steps and then `init --content fixtures/demo --prefix dp --force`. Review every screen at once
with `npm run dojo -- screens --content fixtures/demo` (`.dojo/screens-demo.txt`).
