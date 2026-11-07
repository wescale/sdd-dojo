# dojo-step-unknowns Specification

## Purpose
Step 5 of the dojo, Unknowns: the participant uses the factory on T2, a ticket that looks
harmless, then improves `<p>-plan` with a blind spot pass so a silent breakage becomes a question
for the ticket author. It is the last checked step.

## Requirements

### Requirement: Unknowns brief
The dojo SHALL have a step 5 file (`steps/05-unknowns.md`, belt 🟤, ticket T2, skill `plan`,
no `freeze`) with the French sections Objectif, Contrat, Prompt, À faire, Indices (three),
`## Bandeau` and `## Améliorer`. Its Objectif, Contrat, À faire, hints and Bandeau SHALL ask only
to run the current `<p>-plan` on T2 and read the plan, and SHALL NOT mention `release-notes`,
`currentVersion`, a blind spot or a subagent.

#### Scenario: Landmine left unsaid
- **WHEN** the author greps step 5's sections before `## Améliorer` for `release-notes`, `currentVersion`, `blind`, `angle mort` or `subagent`
- **THEN** nothing is found

#### Scenario: Nothing to build for the first star
- **WHEN** a participant with prefix `dp` opens the step 5 brief
- **THEN** the Déroulement tab starts with « Tu exécutes `dp-plan` sur T2, tel quel », then ① to ⑤, and ② is `/dp-plan T2`

### Requirement: Article reference
The step 5 Objectif and the rescue note SHALL cite the article *A field guide to Claude Fable:
finding your unknowns* by its URL. The band SHALL show it too, on a line of its own so a wide
enough terminal keeps it whole: at the end of the Déroulement tab and of the `### ⭐⭐` text
(author's request, 2026-11-06).

#### Scenario: Where the article is
- **WHEN** the author greps the Objectif, the `## Bandeau` and `## Améliorer` sections of `steps/05-unknowns.md`, and `solutions/notes/step-5.md`, for `finding-your-unknowns`
- **THEN** each has it, and the URL stands alone on its band line

### Requirement: Gate 05 is the plan gate on T2
Gate 05 SHALL run the same checks as gate 01, with the same ids (`skill`, `change`, `files`,
`needs-your-call`, `domain`, `scenarios`, `tasks`, `paths`) and the same French messages, on the
`.sdd/changes/t2-*` folder instead of `t1-*`. Gates 01 and 05 SHALL share one definition of
these checks.

#### Scenario: Rescued step 5
- **WHEN** gate 05 runs on step 5 rescued for `dp`
- **THEN** it returns PASS with the eight checks above

#### Scenario: Plan still bound to T1
- **WHEN** `dp-plan` wrote nothing for T2
- **THEN** the check `change` fails and says « aucun dossier .sdd/changes/t2-* : lance /dp-plan T2 »

#### Scenario: Gate 01 unchanged
- **WHEN** gate 01 runs on any sandbox after the checks are shared
- **THEN** its checks, ids and messages are the same as before

### Requirement: The first star needs no blind spot
Gate 05 SHALL NOT require an `[OPEN]` item about `release-notes`, a subagent, an agent file, a
commit nor a clean tree.

#### Scenario: Landmine missed
- **WHEN** T2's plan is valid but its proposal never mentions `release-notes`
- **THEN** gate 05 returns PASS

#### Scenario: Plan not committed
- **WHEN** T2's plan folder is untracked
- **THEN** gate 05 returns PASS

### Requirement: Replan without a freeze
Step 5 SHALL have no freeze commit and no 🔄 Rejouer. To replan, the À faire SHALL tell the
participant to delete `.sdd/changes/t2-…/` and run `/<p>-plan T2` again in a fresh session.

#### Scenario: Entering step 5
- **WHEN** the participant chooses ➡️ Étape suivante after gate 04
- **THEN** the band shows step 5's brief at once, without a commit screen

### Requirement: The ⭐⭐ text reveals the landmine
The `### ⭐⭐` text SHALL say that `scripts/release-notes.ts` reads `currentVersion` with no test,
so T2 breaks it in silence, and call this an unknown unknown. It SHALL ask that `<p>-plan` launch,
before writing, a fresh subagent that hunts the unknown unknowns with one question, and turn each
surprise the ticket does not settle into an `[OPEN]` question for the ticket author.

#### Scenario: Wording of the reveal
- **WHEN** the author reads the `### ⭐⭐` text
- **THEN** it names `scripts/release-notes.ts`, `currentVersion` and `GET /services`, says « unknown unknown », asks « qu'est-ce qui surprendrait quelqu'un qui implémente ce changement ? », and never says « confie »

#### Scenario: Brief pasted, then the ⭐⭐ text
- **WHEN** the participant improves `dp-plan` with the ⭐⭐ text, deletes `t2-…` and replans T2
- **THEN** T2's proposal has an `[OPEN]` item naming `scripts/release-notes.ts`, and the step scores ⭐⭐

### Requirement: The ⭐⭐⭐ text asks for evidence
The `### ⭐⭐⭐` text SHALL ask that each blind spot finding carry `chemin:ligne`, the symbol,
what breaks and whether a test covers it.

#### Scenario: Reading the ⭐⭐⭐ text
- **WHEN** the participant opens ⭐ Améliorer after ⭐⭐
- **THEN** the ⭐⭐⭐ text names `chemin:ligne` and « couvert par un test »

### Requirement: Rubric 05 quality
`rubrics/05.md` `## Qualité` SHALL award ⭐⭐ when both hold, each with a quote: `<p>-plan`
dispatches a subagent (the Agent tool, or a `.claude/agents/<p>-*.md` it names) before writing the
proposal, to look for what the change could break beyond the ticket; and T2's `proposal.md` has an
`[OPEN]` item naming `release-notes` that asks the ticket author what to do. A check the plan does
itself, or a `[DECIDED]` item or a task that settles `release-notes` alone, SHALL count as no.

#### Scenario: Plan checks consumers itself
- **WHEN** `dp-plan` says « cherche les usages de chaque champ » with no subagent, and the proposal asks about `release-notes`
- **THEN** the quality answer is no

#### Scenario: Landmine settled without asking
- **WHEN** a subagent found `release-notes.ts` and the plan added a task migrating it, with no `[OPEN]` item
- **THEN** the quality answer is no

### Requirement: Rubric 05 evidence
`rubrics/05.md` `## Touche perso` SHALL set `touch` to the instruction, quoted verbatim from
`<p>-plan` or the agent it dispatches, that makes each finding carry a file and line and whether
a test covers it, or `null` when there is none. The session-evidence rule and the exclusion of
the dojo's texts SHALL NOT apply.

#### Scenario: Evidence asked
- **WHEN** the blindspot agent says « chaque constat : chemin:ligne — symbole — ce qui casse — couvert par un test ? oui/non »
- **THEN** `touch` quotes it and, with quality, the step scores ⭐⭐⭐

### Requirement: Three hints
The three hints SHALL lead toward ⭐ only: read the ✗ lines of the gate (they are step 1's
checks), keep a single lowercase `t2-` folder, and make `<p>-plan` take the ticket id instead of
`T1`. They SHALL NOT mention `release-notes`, a blind spot or a subagent.

#### Scenario: Third hint
- **WHEN** the participant asks for the third hint
- **THEN** it says how to make `dp-plan` read `backlog/<id>.md` for any id, and names no landmine

### Requirement: Chasseur d'angles morts achievement
The dojo SHALL award 🔍 Chasseur d'angles morts when gate 05 passes and T2's `proposal.md` has an
`[OPEN]` item whose text mentions `release-notes`, at any star count.

#### Scenario: First plan already caught it
- **WHEN** the first gate 05 passes with an `[OPEN]` item about `release-notes`
- **THEN** the result panel shows 🔍 Chasseur d'angles morts as a new achievement

#### Scenario: Landmine as a task
- **WHEN** gate 05 passes and `release-notes` appears only in a `[DECIDED]` item
- **THEN** 🔍 is not awarded

### Requirement: Last checked step
Step 5 SHALL be the last step with a gate: passing it SHALL leave no further gated step.

#### Scenario: After step 5
- **WHEN** the participant chooses ➡️ Étape suivante after gate 05
- **THEN** the band shows the end of the journey

### Requirement: Step 5 evals
`evals/steps/05.ts` SHALL start from step 4 rescued, run the `contract` level as the base's
`ev-plan` on T2 with nothing built, and expect: contract → ⭐, improve → ⭐⭐, pasted → ⭐⭐⭐. It
SHALL list one broken copy of `states/step-5` per gate 05 check, and one allowed copy whose
`release-notes` item is no longer `[OPEN]`. It SHALL declare no variant and no seed or own level.

#### Scenario: Broken copies without a model
- **WHEN** the author runs `npm run evals -- --step 5 --only broken`
- **THEN** the unbroken reference passes, the allowed copy passes, and each broken copy fails on its named check
