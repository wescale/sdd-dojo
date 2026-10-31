# Design

## Context

See proposal.md for the motivation. Current state, from the foundations:

- `tools/dojo.ts` is the deterministic tool. With no progress, `state` prints `NO_PROGRESS`,
  which points to `init --content fixtures/demo`. `init --prefix` is the only way to create a
  journey.
- `content.ts` parses only phase steps (Objectif, Contrat, Prompt, À faire, Indices).
  `countedSteps` and `position` already leave step 0 out of « étape N/M », and `scoring.ts` has
  `SETUP_BELT` ⚪.
- `Screen` is `brief | menu | gate-result | rescue-done | end`. `record-gate` always goes through
  the `dojo-gate` agent and the judge.
- `check-states.ts` holds `checkPlan` (English messages, ids `t1:files`, `t1:needs-your-call`,
  `t1:domain`, `t1:scenarios`, `t1:tasks`, `t1:paths`) over the shared parsers in `gates/lib/`.
  `states/step-1` (folder `t1-list-environment-deploys`, all items `[DECIDED]`) passes it.
- `needsYourCall` reports any unmarked line, so the « nothing to decide » line that
  `sdd-artifacts` allows currently fails the checker.
- The demo eval harness is step-agnostic: step 1 needs only `evals/steps/01.ts`.

## Goals / Non-Goals

**Goals:**
- Step 0 reuses the foundations' machinery (tool screens, `§MENU`, progress, runner) and adds no
  model work: setup is deterministic and needs no judge.
- One definition of a valid plan, used by gate 01 and by the reference checker.
- Every screen of steps 0 and 1 can be reviewed as plain text before play (gallery).

**Non-Goals:**
- Steps 2–6, their achievements, the facilitator kit.
- Repairing a broken existing sandbox (the participant deletes it; the screen gives the command).
- A gate 01 check that the plan skill left `src/` and `tests/` untouched. It is not in §8.2 and
  would add a contract line. The author can ask for it after play.

## Decisions

### D1. Step 0 is a setup-kind step file plus tool screens

`steps/00-setup.md` has frontmatter `step: 0`, `kind: setup`, `title: Installation`, `belt: ⚪`,
`minutes: 5`, and four French sections: `Bienvenue`, `Installation` (the intro lines above the
tree), `Vue d'ensemble` (ASCII pipeline, two terminals, the per-step loop, §5.2) and
`Comment ça marche` (« Aucune commande à retenir… »). `parseStep` branches on `kind`: a setup
step requires those four sections and no Contrat, Prompt or Indices, and `Step` gains
`kind: "phase" | "setup"` plus a `setup` record of the four texts.

The tree and the command list on the setup screen are not in the file. The tool builds them from
the setup plan (D2), so they always show what will actually run.

*Why:* the author edits all the wording in one place, and the step list already treats step 0 as
the uncounted first step. *Alternative:* hardcode the screens in `screens.ts`. That is less
format work, but the wording would be split between code and content.

### D2. Setup is a tool operation, like rescue

New module `tools/setup.ts`, with commands in `dojo.ts`:

| command | does | needs progress |
|---|---|---|
| `state` (no progress) | welcome screen, menu « 🚀 On commence » → `setup-prefix` | no |
| `screen setup-prefix` | prefix screen, menu: suggested initials (action `setup-plan:<p>`), « ↩️ Retour » | no |
| `setup-plan --prefix <p>` | validates the prefix, plans, prints tree + commands, menu « ✅ Vas-y » (`setup-apply:<p>`) / « ✏️ Changer de préfixe » (`setup-prefix`) | no |
| `setup-apply --prefix <p>` | runs the plan, writes progress, runs gate 00, prints its result | creates it |
| `setup-check` | re-runs gate 00 only (after a fix or installing skill-creator) | yes |
| `screen big-picture` / `screen how-it-works` | the two screens, menu « ➡️ Suite » | yes |

`advance` from step 0 moves to step 1 and shows its brief, as for any step.

`planSetup({ prefix, sandbox })` returns `{ exists, steps: [{ label, command, run }] }`, and both
the plan screen and `applySetup` read it:
1. unless the sandbox exists: copy `sandbox-template/` to `../sandbox`, excluding
   `node_modules`. It runs as `fs.cpSync` with a filter (rsync behaves differently on macOS,
   see foundations D6), so the screen states it as a copy, « copie de sandbox-template/ vers
   ../sandbox (sans node_modules) », and does not show a shell line it would not run;
2. unless `node_modules` exists: `npm ci` in the sandbox (lockfile, reproducible);
3. unless `.git` exists: `git init`, `git add -A`,
   `git -c user.name=<p> -c user.email=<p>@dojo.local commit -m "initial catalog app"`
   (the same committer convention as rescue, so no global git identity is needed);
4. always: gate 00 (which runs `npm test`).

`applySetup` writes `progress.json` before step 1 (via `initProgress` with
`current = { step: 0, screen: "setup" }`), so an interrupted setup resumes. A failing command
stops the operation, and its last 15 output lines go into the result screen.

*Why the tool and not the conductor running commands:* same reasons as rescue (D6 of the
foundations). The screen and the run cannot drift, there are no permission prompts (the tool is
allowlisted), and the operation is tested without a model.

### D3. Progress and screens for step 0

`Screen` gains `setup | big-picture | how-it-works`. `currentScreen` maps them on resume. `setup`
re-renders the last gate 00 result from `lastGate`.

The setup result is recorded by `recordSetup(p, steps, runner, now)`, not by `recordGate`.
There is no agent reply and no judge, and stars stay 0. On PASS, step 0 becomes `passed`, so
`beltOf` gives ⚪. No `GameEvent` is emitted, so `first-pass` cannot fire on setup. `allPassed`
and `no-help-all` still see step 0 as passed with no hints.

Menus:
- gate 00 PASS: « ➡️ Suite » → `screen big-picture`;
- gate 00 FAIL: « 🔁 J'ai corrigé, revérifie » → `setup-check`, « 📋 Revoir le plan » →
  `setup-plan` (from progress). There is no hint or rescue on step 0.

`stepMenu` is never used on step 0.

### D4. Prefix rules and the free field

The prefix must match `^[a-z][a-z0-9]{1,5}$` and must not be `ref`. The suggestion comes from
`git config user.name`: accents stripped, the first letter of the first two words, lowercase
(« Dmytro Podyachiy » → `dp`). With no git name there is no suggested option, and the question
asks the participant to type one.

The conductor gets one new rule. On a menu whose options carry `setup-plan:` actions, a free
answer that is a single word of at most 6 characters is passed to `setup-plan --prefix`. Any
other text is a question (§4 of the skill). An invalid prefix comes back as `{ error }`: the
conductor says it in one line and shows the same menu.

Parameterised actions use the form `<action>:<arg>`. The conductor splits on the first `:` and
passes `--prefix <arg>`.

### D5. Gate 00

`gates/00.ts`, French messages, ids in order. A failure that makes later checks meaningless
returns early (as the demo gate does):

| id | ok when |
|---|---|
| `sandbox` | the sandbox folder exists and is not inside `dojo/` |
| `template` | `src/app.ts`, `backlog/T1.md`, `package.json`, `tests/` exist |
| `git` | `.git` exists and `git rev-list --count HEAD` ≥ 1 |
| `deps` | `node_modules/.bin/vitest` exists |
| `tests` | `npm test` exits 0 (CI=1, 120 s timeout, last lines in the message on failure) |
| `prefix` | the prefix follows D4 |
| `opus` | `.claude/settings.json` has `"model": "opus"` |
| `skill-creator` | `${CLAUDE_CONFIG_DIR:-~/.claude}/plugins/installed_plugins.json` has a key starting with `skill-creator@`, or `${…}/skills/skill-creator/SKILL.md` exists |

The `skill-creator` failure message carries the install command, to type in Terminal 2:
`/plugin install skill-creator@claude-plugins-official`. Task 1.1 checks that command and the
plugin file layout on the current CLI. Tests point `CLAUDE_CONFIG_DIR` at a fixture folder.

*Checked (2026-10-31, Claude Code 2.1.316):* `claude plugin list` shows
`skill-creator@claude-plugins-official`, scope user, enabled. `~/.claude/plugins/installed_plugins.json`
is `{ "version": 2, "plugins": { "skill-creator@claude-plugins-official": [{ "scope": "user",
"installPath", … }] } }`, so the key lives under `plugins` (the check also accepts a top-level key,
for older files). The shell form is `claude plugin install skill-creator@claude-plugins-official`,
and `/plugin install skill-creator@claude-plugins-official` works inside a session. Enabling is
recorded separately (`enabledPlugins` in settings.json); the gate does not check it.

### D6. One plan check for gate 01 and the checker

New `gates/lib/plan.ts` exports `planFindings(sandbox, folder, opts)`, which returns data, not
messages: missing files, Needs-your-call items, unmarked lines and whether a lone line stands
for « nothing to decide », the domain, scenarios (count, incomplete, duplicates), tasks (count,
without command, malformed), and cited paths (invented, ticked but not created).
`checkPlan` in `check-states.ts` keeps its ids and English messages but formats these findings.
Gate 01 formats the same findings in French.

The rule for a lone line: when the section has no `[OPEN]`/`[DECIDED]` item and exactly one
non-empty line, that line stands for « nothing to decide » and passes. This brings the code in
line with `sdd-artifacts`. The checker's behavior changes only in this case, which is more
lenient. `npm run solutions:check` must still pass.

Gate 01 checks, in order, stopping after `change` or `files` fails:

| id | ok when |
|---|---|
| `skill` | `.claude/skills/<p>-plan/SKILL.md`: frontmatter `name: <p>-plan`, non-empty `description` |
| `change` | exactly one `.sdd/changes/t1-*` folder. The message flags an uppercase `T1-*` and lists duplicates |
| `files` | `proposal.md`, `spec-delta.md`, `tasks.md` |
| `needs-your-call` | heading, non-empty, every item marked (or the lone line) |
| `domain` | a `Domain:` line |
| `scenarios` | ≥ 2, unique titles, each with WHEN and THEN |
| `tasks` | ≥ 3 well-formed boxes, each ending with a validation command (`isValidationCommand`) |
| `paths` | every cited path exists in the sandbox or is created by an earlier task |

The gate ignores `.mine/` (the file walker already does). `[OPEN]` items are allowed.

### D7. Step 1 content

`steps/01-plan.md`: `step: 1`, `title: Plan`, `belt: 🟡`, `minutes: 20`, `ticket: T1`,
`skill: plan`.
- *Objectif*: §5.3 wording (create `{prefix}-plan`; why on disk).
- *Contrat*: seven lines, one per check from `skill` to `paths`. The `change` and `files` checks
  share one line.
- *Prompt*: the §5.3 seed in French: read `backlog/<id>.md`, explore the relevant code, write
  `.sdd/changes/<id>-<slug>/` with the three files, then « Mes ajouts : …… ».
- *À faire*: the demo's ①–⑤ wording adapted to `/{prefix}-plan {ticket}` and
  `.sdd/changes/t1-…/`.
- *Indices*: (1) find the contract lines the seed does not cover; (2) write each file's format
  into the skill (headings, markers, scenario shape, task line shape); (3) the rule list to add,
  in prose, with no skill text.

`rubrics/01.md` follows the demo rubric's shape: three yes/no quality questions with quoted
evidence, including the demo's lesson that an example drawn from T1 is not hardcoding. The
own-touch section lists examples (two alternatives per decision, a risks section, test-first
task order, a `Conventions followed` section) and non-examples (anything in the seed or the
contract, vague style rules).

### D8. Step 1 evals

`evals/steps/01.ts`: `base: "template"`, no install (gate 01 runs nothing), `ticket: "T1"`,
`ownRule` « Pour chaque ligne [DECIDED], ajoute l'alternative écartée et pourquoi, en une
phrase. ». The broken mutations run on `referenceSandbox(1)` (state plus the rescued `ev-plan`):
skill without description, change folder renamed to `T1-…`, a second `t1-` folder, the
Needs-your-call heading removed, one item's marker removed, the `Domain:` line removed, the
spec delta cut to one scenario, a THEN line removed, one task's command removed, the tasks cut to
two, and an invented path added to a task. A vitest test also runs these mutations, so
`npm test` covers them without a model.

Gate 00 has no `claude -p` eval: there is no skill to build. Its tests build a sandbox in a temp
folder with `applySetup` (one slow test with a real `npm ci`, skipped when `DOJO_OFFLINE=1`),
then break it (no `.git`, no `node_modules`, a failing test, no Opus, no skill-creator, a bad
prefix).

### D9. Conductor, hook, gallery

- SKILL.md §1: with no journey, show the welcome screen and its menu (the screen now has one).
  The action table gains `setup-prefix`, `setup-plan:<p>`, `setup-apply:<p>`, `setup-check`,
  `big-picture` and `how-it-works`. Before `setup-apply`, say « ⏳ J'installe ton sandbox…
  (≈ 1 min) ».
- `NO_PROGRESS` is gone. The demo stays reachable with `init --content fixtures/demo`, which the
  README for authors (`tools/README.md`) keeps documenting.
- `session-start.mjs`: when `dojo/node_modules` is missing, print « Lance d'abord `npm ci` dans
  `dojo/`, puis tape /dojo. »
- `screens` (gallery) renders the welcome, prefix, plan (new and existing sandbox), gate 00 PASS
  and FAIL (skill-creator missing), big-picture and how-it-works screens, then every step 1
  screen. Run with `--content .`, its output `dojo/.dojo/screens-step-1.txt` is what the author
  reviews.

## Risks / Trade-offs

- [skill-creator's install path or command differs across CLI versions] → task 1.1 checks it.
  The check accepts both the plugin list and a user skill folder, and the message names the
  command. If detection proves unreliable, fall back to the user's « warn only » option after
  asking them.
- [`npm ci` needs the network; corporate proxies] → the failure screen shows npm's last lines and
  offers « revérifie ». The README says network access is needed.
- [Seven contract lines is more than §7's « 1–2 things the seed doesn't mention »] → the author
  chose this, so that later steps can rely on markers and `Domain:`. Hint 3 lists them, and the
  evals confirm a contract-level skill passes.
- [Opus may write `T1-…` or skip `Domain:` even with the contract] → the gate's messages say
  exactly what to change. The contract-level eval must pass in two rounds (§14).
- [The lone-line rule weakens the checker] → it only accepts a section with no items and one
  line. A plan with real questions still needs markers.
- [The free-field prefix rule can mistake a one-word question for a prefix] → the plan screen
  shows the prefix and offers « changer de préfixe », so nothing runs before confirmation.

## Migration Plan

Additive, apart from the shared plan findings in `check-states.ts`. A fresh clone now starts at
step 0. An author journey under `dojo/.dojo/` created with `init` keeps working, and the demo is
unchanged. Rollback = revert the commit.
