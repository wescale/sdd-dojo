# dojo-step-archive Specification

## Purpose
Step 4 of the dojo, Archive: the participant builds a `<p>-archive` skill that puts the finished
T1 change away, then grows it into the factory's living spec, read by the next plan.

## Requirements

### Requirement: Archive brief
The dojo SHALL have a step 4 file (`steps/04-archive.md`, belt 🔵, ticket T1, skill `archive`)
with the French sections Objectif, Contrat, Prompt, À faire, Indices (three), `## Bandeau` and
`## Améliorer`. Its Objectif, Contrat, Prompt, hints and Bandeau Brief SHALL ask only to move the
finished change into the archive, and SHALL NOT mention `.sdd/specs/`, a spec, a domain or the
`Domain:` line.

#### Scenario: Specs left unsaid
- **WHEN** the author greps step 4's sections before `## Améliorer` for `specs` or `Domain`
- **THEN** nothing is found

#### Scenario: What the step builds
- **WHEN** a participant with prefix `dp` opens the step 4 brief
- **THEN** the Déroulement tab starts with « Tu construis `dp-archive` : … », then ①

### Requirement: Seed leaves the contract to the participant
The seed prompt SHALL ask skill-creator for a skill `<p>-archive` that, from a ticket id, puts
the change `.sdd/changes/<id>-<slug>/` into the archive, and SHALL NOT name the dated folder
name, the commit or the clean tree, so that a skill built from the seed alone fails gate 04.

#### Scenario: Seed only
- **WHEN** the eval builds the skill from the seed prompt alone and runs it on T1
- **THEN** gate 04 returns FAIL

### Requirement: notes.md never required
Gate 04, rubric 04 and the hints SHALL NOT require `notes.md`, nor any file of the change folder
beyond what step 1 requires.

#### Scenario: Change without notes.md
- **WHEN** the T1 folder has no `notes.md` and was archived as the contract says
- **THEN** gate 04 returns PASS

### Requirement: Gate 04 skill
Gate 04 SHALL check that `.claude/skills/<p>-archive/SKILL.md` has a frontmatter with
`name: <p>-archive` and a `description`.

#### Scenario: Missing description
- **WHEN** the skill's frontmatter has no `description`
- **THEN** the check `skill` fails and names what is missing

### Requirement: Gate 04 archive move
Gate 04 SHALL check that no `.sdd/changes/t1-*` folder is left, and that `.sdd/archive/` holds
exactly one folder `<AAAA-MM-JJ>-t1-<slug>` with a valid date, whose slug is the one of the T1
folder at the archive base when it is known, and which holds `spec-delta.md` and `tasks.md`.
Each message is in French and says what is there or what is missing.

#### Scenario: Folder copied, not moved
- **WHEN** `.sdd/changes/t1-list-environment-deploys/` is still there next to its archived copy
- **THEN** the check `left` fails and names the folder

#### Scenario: No date in the name
- **WHEN** the folder was moved to `.sdd/archive/t1-list-environment-deploys/`
- **THEN** the check `archived` fails and shows the expected name `<AAAA-MM-JJ>-t1-list-environment-deploys`

#### Scenario: Slug changed
- **WHEN** the archived folder is `2026-11-04-t1-deploys` while the change was `t1-list-environment-deploys`
- **THEN** the check `archived` fails and names both

#### Scenario: Plan files lost
- **WHEN** the archived folder has no `spec-delta.md`
- **THEN** the check `archived` fails and names the missing file

### Requirement: Gate 04 committed and clean
Gate 04 SHALL check that the archived folder is tracked by git, that at least one commit follows
the archive base, and that `git status` is clean. It SHALL NOT run `npm test` nor the acceptance
suite.

#### Scenario: Moved but not committed
- **WHEN** the folder was moved with `mv` and nothing was committed
- **THEN** the check `committed` fails and says the archive must be committed

#### Scenario: Leftover change
- **WHEN** everything is committed except an edited file
- **THEN** the check `clean` fails and lists it

### Requirement: Archive base frozen before the brief
Before step 4's brief, the dojo SHALL show the command that commits the reviewed state and SHALL
run it only on confirmation. The commit message is `dojo: review T1`. Gate 04 counts commits from
the newest `dojo: review T1`, else `dojo: implement T1`, else `dojo: plan T1`, else the root
commit.

#### Scenario: Step 3 just passed
- **WHEN** the participant chooses ➡️ Étape suivante after gate 03
- **THEN** the band shows the commit command for `dojo: review T1` with ✅ Vas-y, and nothing is committed before it

### Requirement: Replay the archive
While step 4 is current and its base is frozen, 🔄 Rejouer T1 SHALL show what it will reset,
then, on confirmation, restore tracked and untracked files to the archive base. It SHALL keep the
factory, including an edited `<p>-plan`, and `*.mine/` folders.

#### Scenario: Improved archive skill
- **WHEN** the participant archived T1, edited `dp-archive` and `dp-plan`, and confirms 🔄 Rejouer T1
- **THEN** `.sdd/changes/t1-<slug>/` is back, `.sdd/archive/` and `.sdd/specs/` are as at `dojo: review T1`, and both edited skills are unchanged

### Requirement: Améliorer texts
The `### ⭐⭐` text SHALL reveal the living spec: the archive folds the scenarios of
`spec-delta.md` into `.sdd/specs/<domain>/spec.md`, the domain coming from the `Domain:` line, so
the factory keeps what the app does after the change folder is put away. The `### ⭐⭐⭐` text
SHALL ask that `<p>-plan` read `.sdd/specs/` before planning, and say why (the next ticket must
stay consistent with what is archived).

#### Scenario: Brief pasted, then ⭐⭐ text
- **WHEN** the participant pastes the Brief and the ⭐⭐ text into the seed
- **THEN** the archive run creates `.sdd/specs/<domain>/spec.md` with the T1 scenarios and the step scores ⭐⭐

### Requirement: Rubric 04 quality
`rubrics/04.md` `## Qualité` SHALL award ⭐⭐ when both hold, each with a quote: the archive skill
says to merge the scenarios of `spec-delta.md` into `.sdd/specs/<domain>/spec.md` with the domain
taken from `Domain:`, and the sandbox's `.sdd/specs/<domain>/spec.md` is committed and holds every
`### Scenario:` title of the archived `spec-delta.md`. It SHALL NOT require replacing same-title
scenarios, a `Source:` line or any spec layout.

#### Scenario: Spec written by hand
- **WHEN** the spec file exists but the skill never mentions `.sdd/specs/`
- **THEN** the quality answer is no

### Requirement: Rubric 04 next plan reads the spec
`rubrics/04.md` `## Touche perso` SHALL set `touch` to the line of
`.claude/skills/<p>-plan/` (any file) that makes the plan read `.sdd/specs/`, quoted verbatim, or
`null` when there is none. The session-evidence rule and the exclusion of the dojo's texts SHALL
NOT apply: a line from the Améliorer text or from the rescued reference plan counts.

#### Scenario: Rescued plan
- **WHEN** the participant's `dp-plan` is the rescued reference plan, which reads `.sdd/specs/*/spec.md`, and the archive writes the spec
- **THEN** the step scores ⭐⭐⭐ on its first gate

#### Scenario: Plan untouched
- **WHEN** `dp-plan` never mentions `.sdd/specs/`
- **THEN** `touch` is `null` and the step scores at most ⭐⭐

### Requirement: Three hints
The three hints SHALL lead toward ⭐ only: the contract lines the seed misses, how a run unfolds
(check `tasks.md` is ticked if they wish, `git mv` to the dated folder, commit, clean tree), then a
text to give skill-creator. They SHALL NOT mention specs, the domain or `<p>-plan`.

#### Scenario: Third hint
- **WHEN** the participant asks for the third hint
- **THEN** it gives a text naming `.sdd/archive/<AAAA-MM-JJ>-<id>-<slug>/`, `git mv`, the commit and `git status --short`, and no `.sdd/specs/`

### Requirement: Step 4 evals
`evals/steps/04.ts` SHALL start from step 3 rescued and frozen as `dojo: review T1`, with the
simulated participant's `ev-plan` stripped of every `.sdd/specs` mention, and SHALL expect: seed →
FAIL, contract → ⭐ or ⭐⭐ (specs may be guessed), improve → ⭐⭐, pasted → ⭐⭐⭐. It SHALL list one
broken copy of `states/step-4` per gate 04 check, and one positive copy without `notes.md`. It
SHALL declare no variant.

#### Scenario: Broken copies without a model
- **WHEN** the author runs `npm run evals -- --step 4 --only broken`
- **THEN** the unbroken reference passes and each copy fails on its named check
