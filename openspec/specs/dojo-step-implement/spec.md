# dojo-step-implement Specification

## Purpose
Step 2 of the SDD Dojo: the participant builds `<p>-implement`, which turns the T1 plan into
committed, tested code, and the dojo checks it with gate 02 and rubric 02 (design §7, §8.2).

## Requirements

### Requirement: Implement brief
The step 2 brief SHALL be in French and SHALL give the objective with its why, the contract (one
line per gate 02 check), the seed prompt to paste with the prefix filled in, the ①–⑤ loop run on
T1, and a band section with the Déroulement lines ①–⑤ and the Brief (one goal line, then the
contract as `- ` lines), every line at most 70 columns.

#### Scenario: Brief for dp
- **WHEN** a participant with prefix `dp` reaches step 2
- **THEN** the brief asks for `dp-implement`, ③ says to restart claude before `/dp-implement T1`, and ④ names 🔄 Rejouer

### Requirement: Seed leaves the contract to the participant
The seed prompt SHALL only ask to read the plan of a ticket and carry out its tasks in order. It
SHALL NOT mention ticking boxes, tests, the acceptance suite, commits, `[OPEN]` items, scenario
coverage or `notes.md`.

#### Scenario: Seed-only factory
- **WHEN** a skill built from the seed prompt alone is run on T1
- **THEN** gate 02 fails

### Requirement: Contract limited to the first star
The contract SHALL cover only gate 02's checks. It SHALL NOT state the ⭐⭐ and ⭐⭐⭐ points:
blocking on `[OPEN]`, scenario coverage, `notes.md` and an own coding rule.

#### Scenario: Pasted Brief
- **WHEN** the participant pastes the seed prompt and the band Brief as is, then runs the skill on T1
- **THEN** gate 02 passes and the step scores ⭐

### Requirement: Gate 02 skill check
Gate 02 SHALL check that `.claude/skills/<p>-implement/SKILL.md` has frontmatter with
`name: <p>-implement` and a non-empty `description`.

#### Scenario: Wrong name
- **WHEN** the frontmatter says `name: implement`
- **THEN** the skill check fails and its message names the expected `dp-implement`

### Requirement: Gate 02 plan done
Gate 02 SHALL require exactly one `.sdd/changes/t1-*` folder whose `tasks.md` has at least one
task and only ticked boxes (`- [x]`).

#### Scenario: Box left unticked
- **WHEN** one task of `tasks.md` is still `- [ ]`
- **THEN** the ticked check fails and gives that task's line

### Requirement: Gate 02 tests and acceptance
Gate 02 SHALL require changed or added files under `tests/` since the plan commit, `npm test`
green with the template's `test` script and no skipped or todo test, and the hidden T1
acceptance suite green.

#### Scenario: Endpoint wrong on limits
- **WHEN** the code clamps `?limit=80` to 50 instead of answering 400
- **THEN** the acceptance check fails and names the failing acceptance test, never its code

#### Scenario: No test written
- **WHEN** `tests/` is identical to the plan commit
- **THEN** the tests-changed check fails

### Requirement: Gate 02 committed
Gate 02 SHALL require at least one commit after the plan commit and a clean working tree. Files
ignored by git (the factory) and `*.mine/` folders SHALL NOT make the tree dirty.

#### Scenario: Work not committed
- **WHEN** the code is right but `git status --short` lists `src/routes/deploys.ts`
- **THEN** the clean check fails and names that file

#### Scenario: Skill edited after the run
- **WHEN** the participant edits `.claude/skills/dp-implement/SKILL.md` after the commit
- **THEN** the clean check passes

### Requirement: Same definition as the reference checker
The implement checks of gate 02 and of the reference state checker SHALL come from one shared
implementation, and the reference state of step 2, with its skill installed under a prefix,
SHALL pass gate 02.

#### Scenario: Rescued step 2
- **WHEN** step 2 is rescued for prefix `dp`
- **THEN** gate 02 on the sandbox returns PASS

### Requirement: Plan frozen before implementing
Before step 2's brief, the dojo SHALL show the command that commits the plan, and SHALL run it
only on confirmation. The commit message is `dojo: plan T1`, committed as the prefix. It SHALL
commit even when the tree is clean (an empty commit), so the plan commit can always be found.

#### Scenario: Step 1 just passed
- **WHEN** the participant chooses ➡️ Étape suivante after gate 01 with an untracked `.sdd/`
- **THEN** the band shows `git add -A` and the commit command with ✅ Vas-y, and nothing is committed before it

#### Scenario: Resume before confirming
- **WHEN** the participant restarts claude before confirming
- **THEN** the band shows the same freeze panel

### Requirement: Replay T1
While step 2 is current and the plan is frozen, a 🔄 Rejouer T1 button SHALL show what it will
reset, then, on confirmation, restore the sandbox's tracked and untracked files to the plan
commit. It SHALL keep the factory and `*.mine/` folders.

#### Scenario: Improved skill
- **WHEN** the participant edited `dp-implement` and confirms 🔄 Rejouer T1
- **THEN** `tasks.md` has no ticked box, `src/` and `tests/` match the plan commit, and the edited skill is unchanged

### Requirement: Améliorer texts
The step file SHALL have an `## Améliorer` section with the text for ⭐⭐ (stop on `[OPEN]` and
check scenario coverage) and the text for ⭐⭐⭐ (`notes.md` with `## Deviations` and an own
coding rule). The band SHALL show them only after a PASS, and only on the ⭐ Améliorer screen.

#### Scenario: First PASS
- **WHEN** gate 02 passes with ⭐
- **THEN** the result panel shows no Améliorer text, and ⭐ Améliorer shows the ⭐⭐ text then the ⭐⭐⭐ text

### Requirement: Rubric 02 quality
Rubric 02's `## Qualité` SHALL ask, with quotes as evidence: the skill has an explicit step that
stops without changing files while an `[OPEN]` item remains; and the skill checks before its
commit that each `spec-delta.md` scenario has a covering test, which the tests confirm.

#### Scenario: Implicit blocking
- **WHEN** the skill only says to read the plan carefully and contains no stop on `[OPEN]`
- **THEN** the judge answers no and the step stays at ⭐

### Requirement: Rubric 02 own touch
Rubric 02's `## Touche perso` SHALL require both a `notes.md` with `## Deviations` in the change
folder and a coding rule quoted from the skill. That rule is a clean-code principle with how it
applies, a TypeScript rule or a coverage requirement. It SHALL exclude what skill-creator adds on
its own.

#### Scenario: Test-first only
- **WHEN** the skill's only extra rule is « write the test before the code » and `notes.md` exists
- **THEN** the judge returns no touch

#### Scenario: Rule without deviations
- **WHEN** the skill says « no function above cyclomatic complexity 5 » but there is no `notes.md`
- **THEN** the judge returns no touch

### Requirement: Three hints
Step 2 SHALL have three hints of increasing precision that lead to ⭐: compare the contract with
the seed, then describe the run in the skill (tick after the command passes, tests, commit,
clean tree), then a near-literal set of rules. No hint SHALL contain a full skill or the
⭐⭐/⭐⭐⭐ points.

#### Scenario: Third hint
- **WHEN** the participant asks for a third hint
- **THEN** it lists the missing rules in one paragraph and says to press 🔄 Rejouer T1, restart claude and rerun `/<p>-implement T1`

### Requirement: Step 2 evals
Step 2 SHALL have an eval input (base: step 1 rescued and frozen, ticket T1, the improve and own
additions) and one broken copy of `states/step-2` per gate 02 check, each expected to fail that
check. The improve-level skill SHALL also be run on a plan with an `[OPEN]` item and SHALL leave
`src/` and `tests/` unchanged.

#### Scenario: Broken copies
- **WHEN** the broken evals run on step 2
- **THEN** every mutation makes gate 02 fail with its expected check id, without any model call

### Requirement: Rubric 02 own touch asked by the participant
On top of `notes.md` with `## Deviations` and the rule seen in the diff, rubric 02's own touch
SHALL require, when the session extract has sessions, that the participant asked for the coding
rule themselves. A coding rule skill-creator added alone SHALL NOT count, even when it is applied.

#### Scenario: Coverage rule invented by skill-creator
- **WHEN** the participant pasted the Brief and both Améliorer texts, skill-creator added « couverture ≥ 80 % », `notes.md` has `## Deviations`, and the extract has the build session
- **THEN** the judge returns no touch and the step gets ⭐⭐ at most

#### Scenario: Typed coding rule
- **WHEN** the participant typed « pas de `any` dans le code » in the build session, the skill holds that rule, the diff respects it and `notes.md` has `## Deviations`
- **THEN** the judge quotes the rule as the touch

### Requirement: ⭐⭐⭐ text says the rule comes from the participant
The ⭐⭐⭐ text of step 2's `## Améliorer` SHALL say, in at most 70 columns per line, that the
coding rule must be asked by the participant in Terminal 2 and that a rule skill-creator adds
alone does not count.

#### Scenario: ⭐ Améliorer panel
- **WHEN** gate 02 passes with ⭐ and the participant opens ⭐ Améliorer
- **THEN** the ⭐⭐⭐ text includes that line
