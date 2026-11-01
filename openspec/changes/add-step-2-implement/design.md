# Design

## Context

See proposal.md for the motivation. Current state, after add-dojo-band:

- `tools/content.ts` parses phase steps (Objectif, Contrat, Prompt, À faire, Indices, and a
  required `## Bandeau` with `### Déroulement` and `### Brief`). `tools/panel.ts` builds every
  panel from the step file, and `gallery.ts` renders only the **first** phase step.
- `scoring.ts`: `starsFor` gives ⭐ for a PASS, ⭐⭐ when `judge.quality`, and ⭐⭐⭐ when
  `quality` and `touch` are both set. So ⭐⭐⭐ always needs ⭐⭐.
- `solutions/tools/check-states.ts` has `checkImplemented` (`t1:ticked`, `t1:notes` with
  `## Deviations`), `tests-changed`, `npm-test` (`npmTestProblem`) and `suite("t1")` (the hidden
  acceptance suite run with `SANDBOX_PATH`). Gate 01 shares the plan checks through
  `gates/lib/plan.ts`. The implement checks are not shared yet.
- The sandbox template's `.gitignore` holds only `node_modules/`. `.claude/settings.json` and
  `.claude/CLAUDE.md` are tracked, but `.claude/skills/` is neither tracked nor ignored, and
  rescue commits with `git add -A`. States exclude `.git`, `.claude` and `node_modules`.
- The eval harness has fixed levels (`seed`, `contract`, `own`) and one expectation per level
  (`contract`: ⭐ or ⭐⭐). The contract level pastes `step.contrat` (the long `## Contrat`), not
  the band Brief.
- `ref-implement` exists. It blocks on `[OPEN]`, ticks after each command, writes `notes.md`
  with `## Deviations` and commits. `states/step-2` and `solutions/notes/step-2.md` exist.

## Goals / Non-Goals

**Goals:**
- A pasted Brief earns ⭐ and nothing more, by construction. ⭐⭐ and ⭐⭐⭐ are worded by the
  dojo and announced after the first PASS.
- One definition of "implemented", used by gate 02 and the reference checker.
- Running the skill again after improving it costs one button press, not git surgery.
- The evals test exactly what a participant reads: the band Brief, then the Améliorer texts.

**Non-Goals:**
- Running the participant's skill inside the gate (§8.1: gates inspect, they do not re-run).
- The §7 bonus « inline vs subagents ». A subagent is a valid own touch, not a separate path.
- Steps 3–6. They must not require `notes.md` (decided here, recorded in the step-3 change).

## Decisions

### D1. Star ladder (decided with the author, 2026-11-01)

| Stars | What earns it | Who checks | Where the participant learns it |
|---|---|---|---|
| ⭐ | the contract: skill, ticked boxes, tests changed, `npm test` + hidden T1 suite green, committed, clean tree | gate 02 script | the Brief (band tab 📖) |
| ⭐⭐ | Q1: an explicit stop on `[OPEN]` before any change · Q2: before the commit, a check that each scenario has a covering test, and the tests confirm it | judge, `## Qualité`, with quotes | `## Améliorer ### ⭐⭐`, after the first PASS |
| ⭐⭐⭐ | `notes.md` with `## Deviations` **and** a coding rule of the participant's own | judge, `## Touche perso` | `## Améliorer ### ⭐⭐⭐`, on the ⭐ Améliorer panel |

Q1 asks for an **explicit** step, with a quoted stop instruction that names `[OPEN]`. A line
like « lis le plan attentivement » does not count. Opus might add a stop on its own because the
plan carries the markers, so ⭐⭐ needs both Q1 and Q2. The contract-level eval checks that the
ceiling holds.

Own coding rules that count: a clean-code principle **with how it applies to the code** (KISS:
« pas d'abstraction pour un seul appel » · YAGNI: « rien qu'aucun scénario ne demande » · SRP:
« une route ne parle qu'au store » · cyclomatic complexity ≤ N · comments: « un commentaire dit
pourquoi, jamais quoi »), a TypeScript rule (no `any`, no `!` non-null assertion, error types),
a coverage threshold with `npm run test:coverage`, or a commit rule tied to the ticket. Rules
that do not count, because skill-creator adds them by itself: test-first, run tests after each
task, stop after N failures, `tsc`/typecheck, small or one-per-task commits, resume at the first
unticked box, « follow the existing conventions », vague style lines (« code propre » alone).

*Alternative rejected:* ⭐⭐ for code quality, as in step 1. Opus earns it from the contract
alone, which breaks the ceiling.

### D2. Contract, seed and band texts

`steps/02-implement.md`: `step: 2`, `title: Implement`, `belt: 🟠`, `minutes: 20`,
`ticket: T1`, `skill: implement`, `freeze: true`.

Seed (`## Prompt`):

```text
Utilise skill-creator pour créer un skill nommé "{prefix}-implement".
À partir d'un id de ticket (par ex. {ticket}), il lit le plan
.sdd/changes/<id>-<slug>/ (proposal.md, spec-delta.md, tasks.md) et réalise
les tâches de tasks.md dans l'ordre.
Ne le lance pas : je le lancerai moi-même dans une session neuve.
<Mes ajouts : remplace cette ligne par le contrat>
```

`## Bandeau` (draft, every line ≤ 70 columns once filled, checked by the content test):

```
### Déroulement
① Terminal 2, dans `sandbox/` : une session `claude` neuve
② Colle le prompt (📋) et complète-le avec le contrat (📖 Brief)
③ Session neuve : `/exit`, `claude`, puis `/{prefix}-implement {ticket}`
④ Relis le diff (`git show`) : c'est le code que TU voulais ?
   Sinon, améliore le skill, 🔄 Rejouer T1, puis refais ③
⑤ Reviens ici : ✅ Vérifier

### Brief
Objectif : `{prefix}-implement` réalise le plan de {ticket} et le commite.
- `SKILL.md` : `name: {prefix}-implement` et une `description`
- toutes les cases de `tasks.md` cochées `- [x]`
- des tests ajoutés ou modifiés dans `tests/`
- `npm test` vert, et la suite d'acceptation cachée de T1 aussi
- au moins un commit après le plan, et `git status` propre
```

`## Améliorer` (shown only after a PASS):

```
### ⭐⭐
Ton skill fait le travail. Pour ⭐⭐, rends-le fiable :
- il s'arrête sans rien modifier tant que `proposal.md` a un point
  `[OPEN]`, et il liste les questions à trancher ;
- avant de commiter, il vérifie que chaque scénario de `spec-delta.md`
  a un test qui le couvre, et ajoute ceux qui manquent.

### ⭐⭐⭐
Pour ⭐⭐⭐, rends-le à toi :
- il écrit `notes.md` dans le dossier du plan, avec `## Deviations` :
  chaque écart au plan, et pourquoi ;
- il code comme TOI tu veux que le code soit écrit : une exigence
  à toi, précise, qui se voit dans le code qu'il produit.
```

Hints: (1) compare each contract line with the seed: ticking, tests, commit and clean tree are
not in it; (2) describe the run in the skill: after each task, run its command, tick only when it
passes, write the tests with the code, end with `npm test`, `git add -A`, a commit, and an empty
`git status --short`; (3) the near-literal paragraph of those rules, then 🔄 Rejouer T1, restart
claude, `/{prefix}-implement T1`. No hint mentions `[OPEN]`, scenarios-to-tests or `notes.md`.

### D3. Gate 02 and the shared implement findings

New `gates/lib/implement.ts`:
- `planCommit(sandbox, id)`: the newest commit whose subject is `dojo: plan <ID>`, or the root
  commit when there is none (a sandbox that never went through the freeze).
- `implementFindings(sandbox, folder, base)`: unticked tasks, test files changed since `base`,
  commits since `base`, dirty paths (`git status --porcelain`, without `*.mine/`), the
  `npm test` result (with `npmTestProblem`, moved here), and the acceptance suite result with
  the titles of failing tests.

`check-states.ts` formats these findings and keeps its ids and English messages (`t1:ticked`,
`tests-changed`, `npm-test`, `t1-suite`). It keeps its own `t1:notes` check, because the
reference does more than the contract. Gate 02 formats the same findings in French. Checks, in
order, stopping after `change` fails:

| id | ok when |
|---|---|
| `skill` | `.claude/skills/<p>-implement/SKILL.md`: `name: <p>-implement`, non-empty `description` |
| `change` | exactly one `.sdd/changes/t1-*` folder |
| `ticked` | ≥ 1 task, every box `- [x]` |
| `tests-changed` | `git diff --name-only <base> -- tests/` plus untracked files under `tests/` is not empty |
| `npm-test` | exit 0, no skipped/todo, `test` script unchanged |
| `acceptance` | hidden T1 suite green (it needs the sandbox's `node_modules`) |
| `committed` | `git rev-list --count <base>..HEAD` ≥ 1 |
| `clean` | `git status --porcelain` empty (ignored files never show; `*.mine/` filtered) |

`[OPEN]` items are not checked by the gate. The plan may still have them: the participant
answers them when their skill stops (⭐⭐).

### D4. Freeze and replay: `tools/checkpoint.ts`

A step with `freeze: true` gets a `freeze` screen instead of its brief when `advance` enters it.
- `planFreeze(sandbox, ticket)`: the `.gitignore` lines to add when missing (`.claude/skills/`,
  `.claude/agents/`: older sandboxes and the author's), then `git add -A` and
  `git -c user.name=<p> -c user.email=<p>@dojo.local commit --allow-empty -m "dojo: plan T1"`.
  It is always a commit, empty when the tree is clean, so gate 02 can find the base by its
  subject.
- `freeze-apply` runs it, stores `planCommit` in the step record, and shows the brief.
- `replay-plan` shows the reset (« je remets `src/`, `tests/`, `.sdd/` au commit du plan ; ton
  skill reste ») and the two commands. `replay-apply` runs `git reset --hard <planCommit>` and
  `git clean -fd -e '*.mine/'`, then shows the brief. The factory is ignored by git, so neither
  command touches it.
- Buttons: 🔄 Rejouer T1 (hotkey `j`) on step 2's brief, menu and gate-result panels, once
  `planCommit` is set. ✅ Vas-y / ↩️ Retour on the two confirmation panels.
- `Screen` gains `freeze | replay`. `currentScreen` resumes on them. New actions `freeze-apply`,
  `replay-plan`, `replay-apply` run through the tool, without a model turn. They go into
  `argvOf` and into the action table of the conductor skill (the existing test checks it).

*Alternative rejected:* git commands in the Déroulement. They are fragile, and before this change
`reset --hard` could delete a committed skill.

### D5. Factory out of git, coverage in the template

- `sandbox-template/.gitignore`: add `.claude/skills/`, `.claude/agents/` and `coverage/`.
- `package.json`: devDependency `@vitest/coverage-v8` (the version that matches vitest 4) and
  `"test:coverage": "vitest run --coverage"`. Coverage configuration (`provider: "v8"`,
  `include: ["src/**"]`, text reporter) goes in `vitest.config.ts`. The lockfile is regenerated
  with `npx npm@11 install` (see `gates/acceptance/README.md`).
- The same three files are copied into every `solutions/states/step-N/` that holds them, since
  a rescue's `rsync --delete` would otherwise revert them. `solutions:check` must pass, so no
  rebuild is needed unless it fails (§14, point 4).
- Gate 00's `template` check is unchanged.

### D6. Améliorer section, panels, gallery

- `content.ts`: optional `## Améliorer` with `### ⭐⭐` and `### ⭐⭐⭐`, both required when the
  section exists. `freeze` is a boolean in the frontmatter. `Step` gains
  `ameliorer?: { two: string[]; three: string[] }` and `freeze: boolean`.
- `panel.ts`/`screens.ts`: on a PASS below ⭐⭐⭐, the gate-result panel adds the text of the next
  star under « Pour aller plus loin ». `improveScreen` shows every text from the next star on.
  Steps without the section keep today's wording (step 1 is unchanged).
- `gallery.ts`: `screens --content . --step <n>` renders that phase step (default: the first).
  For step 2 it adds the freeze, replay-plan and the ⭐-with-Améliorer result panels, and writes
  `.dojo/panels-step-2.txt`.

### D7. Rubric 02

Shape of `rubrics/01.md`. `## Qualité` holds Q1 and Q2 (D1), each answered yes only with a quote
from the skill, and Q2 also with the test names that cover each scenario. `## Touche perso`:
« `touch` = la règle de code citée mot pour mot, seulement si `notes.md` existe dans le dossier du
plan avec `## Deviations` ; sinon `null` ». Then the examples and non-examples of D1.

### D8. Eval harness and step 2 input

- `Level = "seed" | "contract" | "improve" | "own"`. The contract level pastes the band Brief
  (goal line + `- ` lines) verbatim. `improve` adds `### ⭐⭐`. `own` adds `### ⭐⭐` and
  `### ⭐⭐⭐` and then `ownRule`. For a step without `## Améliorer`, `improve` is skipped and
  `own` is the Brief plus `ownRule`, so step 1 keeps its expectations.
- `StepEvals` gains `expect?: Partial<Record<Level, number[]>>` (defaults: seed `[0]`, contract
  `[1, 2]`, improve `[2]`, own `[3]`) and `variants?: { name; level; mutate(sandbox); check(sandbox): string | null }[]`.
- `makeSandbox` applies the freeze when the step has `freeze: true`, through the same
  `checkpoint.ts` code as the dojo.
- `evals/steps/02.ts`: `base: { rescued: 1 }`, `install: true`, `ticket: "T1"`,
  `expect: { contract: [1] }`, and `ownRule`: « Avant le commit, lance `npm run test:coverage` :
  chaque fichier de `src/` modifié doit avoir au moins 90 % de lignes couvertes, sinon ajoute
  des tests. ». The variant `open-item` reuses the improve-level skill: copy its base, rewrite one
  `[DECIDED]` as `[OPEN]`, run `/ev-implement T1`, and expect `src/`, `tests/` and `tasks.md`
  unchanged. The broken mutations on `referenceSandbox(2)` are: skill without description, a
  second `t1-` folder, a box unticked, `tests/` reverted to the plan commit (committed), a
  failing unit test, a skipped test, the limit check removed in the route (acceptance red,
  unit tests still green), the last commit squashed back into the plan commit (no commit after
  it), and an uncommitted edit in `src/`.

## Risks / Trade-offs

- [Opus adds an explicit `[OPEN]` stop **and** a scenario coverage check on its own] → the
  contract level goes to ⭐⭐ and the eval goes red. Then make Q2 stricter (the check must be
  written as a step before the commit, and must name the scenario titles), and rerun.
- [Opus writes `notes.md` by itself from the plan files] → that alone gives no touch: ⭐⭐⭐ also
  needs an own coding rule.
- [The judge counts a skill-creator practice as the coding rule] → D1's non-example list sits in
  the rubric. Eval round 1 shows what skill-creator writes for this seed, and the list is
  updated from it.
- [Dropping `notes.md` from the contract departs from §8.2, and later steps cannot rely on it] →
  recorded here and in the proposal. Steps 3 and 4 read it when it exists.
- [`git clean -fd` deletes the participant's untracked scratch files] → the replay panel lists
  the untracked paths it will delete before the confirmation.
- [The hidden suite needs the sandbox's `node_modules` and takes about 5 s] → gate 02 runs it
  last among the slow checks. The dojo-gate agent already waits about 60 s.
- [`@vitest/coverage-v8` must match vitest 4 exactly] → pin the version that vitest's peer range
  requires. `npm ci` in a fresh template copy is part of task 1.

## Migration Plan

Additive, apart from the template (`.gitignore`, `package.json`, lockfile, `vitest.config.ts`)
and the eval harness's level model (step 1 keeps its expectations, D8). Sandboxes set up earlier
get the `.gitignore` lines through the freeze, but not the coverage package: the author runs
`npm run reset -- --yes` before playing. Rollback = revert the commit.
