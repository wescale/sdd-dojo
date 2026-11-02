# dojo-step-plan Specification

## Purpose

Step 1 of the SDD Dojo: the participant builds `<p>-plan`, which turns a ticket into a change
folder on disk, and the dojo checks it on T1 (design §5.3, §7, §8.2).

## Requirements

### Requirement: Plan brief
The step 1 brief SHALL be in French and SHALL give the objective with its why (a plan in the chat
does not survive `/clear`), the contract (one line per gate 01 check), the seed prompt to paste
with the prefix filled in, and the ①–⑤ loop run on T1.

#### Scenario: Brief for dp
- **WHEN** a participant with prefix `dp` reaches step 1
- **THEN** the brief asks for `dp-plan`, the seed prompt names `dp-plan` and T1, and step ③ says to restart claude before `/dp-plan T1`

### Requirement: Seed leaves the contract to the participant
The seed prompt SHALL ask only to read the ticket, explore the code and write `proposal.md`,
`spec-delta.md` and `tasks.md`. It SHALL NOT mention `Needs your call`, the markers, the
`Domain:` line, WHEN/THEN scenarios, validation commands or real paths, and SHALL NOT mention
blind spots.

#### Scenario: Seed-only factory
- **WHEN** a skill built from the seed prompt alone is run on T1
- **THEN** gate 01 fails

### Requirement: Gate 01 skill check
Gate 01 SHALL check that `.claude/skills/<p>-plan/SKILL.md` has frontmatter with
`name: <p>-plan` and a non-empty `description`.

#### Scenario: Wrong name
- **WHEN** the frontmatter says `name: plan`
- **THEN** the skill check fails and its message names the expected `dp-plan`

### Requirement: Gate 01 change folder
Gate 01 SHALL require exactly one folder matching `.sdd/changes/t1-<slug>/` (lowercase id,
`.mine/` ignored) holding `proposal.md`, `spec-delta.md` and `tasks.md`.

#### Scenario: Plan never run
- **WHEN** no `.sdd/changes/t1-*` folder exists
- **THEN** the check fails and its message says to run `/<p>-plan T1`

#### Scenario: Uppercase id
- **WHEN** the folder is `.sdd/changes/T1-deploys-by-env/`
- **THEN** the check fails and its message asks for a lowercase `t1-`

#### Scenario: Two plans
- **WHEN** two `t1-*` folders exist
- **THEN** the check fails and names both

### Requirement: Gate 01 Needs your call
Gate 01 SHALL require a `## Needs your call` heading in `proposal.md`, with a non-empty body
whose every item starts with `[OPEN]` or `[DECIDED]`, or a single line saying there is nothing
to decide. `[OPEN]` items SHALL be allowed at step 1.

#### Scenario: Unmarked item
- **WHEN** one item under the heading starts with neither marker
- **THEN** the check fails and quotes the start of that item

#### Scenario: Open question left
- **WHEN** an item is `[OPEN]`
- **THEN** the check passes

### Requirement: Gate 01 spec delta
Gate 01 SHALL require a `Domain: <domain>` line in `spec-delta.md` and at least two
`### Scenario:` blocks with unique titles, each holding at least one WHEN line and one THEN line.

#### Scenario: Scenario without THEN
- **WHEN** one of two scenarios has no THEN line
- **THEN** the scenarios check fails and names that scenario

#### Scenario: No domain
- **WHEN** `spec-delta.md` has no `Domain:` line
- **THEN** the domain check fails

### Requirement: Gate 01 tasks
Gate 01 SHALL require at least three `- [ ]` or `- [x]` tasks in `tasks.md`, each ending with a
validation command in backticks.

#### Scenario: Task without command
- **WHEN** one task ends with plain text
- **THEN** the tasks check fails and gives that task's line

### Requirement: Gate 01 real paths
Every file path cited in `tasks.md` SHALL exist in the sandbox or be created by an earlier task
of the same list.

#### Scenario: Invented path
- **WHEN** a task cites `src/routes/environments.ts` and no earlier task creates it
- **THEN** the paths check fails and names that path

### Requirement: Same definition as the reference checker
The plan checks of gate 01 and of the reference state checker SHALL come from one shared
implementation, and the reference state of step 1, with its skill installed under a prefix,
SHALL pass gate 01.

#### Scenario: Rescued step 1
- **WHEN** step 1 is rescued for prefix `dp`
- **THEN** gate 01 on the sandbox returns PASS

### Requirement: Rubric 01
The step 1 rubric SHALL ask yes/no questions with quoted evidence. Quality: the scenarios cover
the unknown environment and the limit bounds, the tasks cite the files the change touches and
can be done one at a time, and the skill is generic (an example taken from T1 does not count
against it). Own touch: a rule from neither the seed nor the contract that changes the plan, and
that the participant asked for in their sandbox sessions when the session extract has any.

#### Scenario: Hardcoded ticket
- **WHEN** the skill always reads `backlog/T1.md`
- **THEN** the judge answers no on genericity and the step gets at most ⭐

#### Scenario: Two alternatives added by skill-creator
- **WHEN** the skill requires two argued alternatives per decision, the extract has the build session, and the participant only pasted the seed and the Brief
- **THEN** the judge returns no touch

#### Scenario: Two alternatives asked by the participant
- **WHEN** the participant typed « pour chaque décision, donne deux alternatives argumentées » in the build session and the skill holds that rule
- **THEN** the judge quotes the rule as the touch

### Requirement: Three hints
Step 1 SHALL have three hints of increasing precision: first compare the contract with the seed,
then describe each file's format in the skill, then a near-literal set of rules to add. No hint
SHALL contain a full skill.

#### Scenario: Third hint
- **WHEN** the participant asks for a third hint
- **THEN** it lists the missing format rules in one paragraph and says to restart claude and rerun `/<p>-plan T1`

### Requirement: Step 1 evals
Step 1 SHALL have an eval input (base template, ticket T1, one own rule) and one broken copy of
`states/step-1` per gate 01 check, each expected to fail that check. The eval rounds SHALL meet
the expectations of design §14 before hand-off to the author.

#### Scenario: Broken copies
- **WHEN** the broken evals run on step 1
- **THEN** every mutation makes gate 01 fail with its expected check id, without any model call
