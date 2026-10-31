# dojo-conductor Specification

## Purpose
The `/dojo` guide in Terminal 1: one command that resumes the journey, shows each step's brief,
offers every next action as a menu, answers questions without giving solutions, and dispatches
gates, hints and rescue (design §5.1–5.3).

## Requirements

### Requirement: Single entry point
`/dojo` SHALL be the only command a participant needs. Every next action SHALL be offered as a
menu whose question invites a free question (« …ou pose-moi une question »). With no journey
yet, `/dojo` SHALL start step 0 (welcome and setup).

#### Scenario: Step menu
- **WHEN** a step brief is shown
- **THEN** the menu offers ✅ valider, 🤔 indice, 🛟 Sauve-moi and 📋 progression

#### Scenario: No journey yet
- **WHEN** `/dojo` is typed and no progress file exists
- **THEN** the welcome screen of step 0 is shown, not the demo instructions

#### Scenario: Prefix typed in the free field
- **WHEN** the prefix menu is shown and the participant types a valid prefix in the free field
- **THEN** it is taken as the prefix, and any other text is answered as a question before the same menu is shown again

### Requirement: Screens identical for everyone
Screen text SHALL be produced by the dojo tool from the step files and the progress file, and
the conductor SHALL print it verbatim. Participant-facing text SHALL be in French. Prompts to
paste SHALL be in French too, with the participant's prefix filled in.

#### Scenario: Prefix in the seed prompt
- **WHEN** a participant with prefix `dp` views a brief whose seed names `{prefix}-note`
- **THEN** the prompt shown names `dp-note`

### Requirement: Step file format
Each step SHALL be described by one file with frontmatter (step, title, belt, minutes) and the
sections Objectif, Contrat, Prompt, À faire and Indices (exactly three). A setup step
(`kind: setup`) SHALL instead have the sections Bienvenue, Installation, Vue d'ensemble and
Comment ça marche. A malformed step file SHALL be reported by the tool, not rendered partially.

#### Scenario: Missing hint
- **WHEN** a step file has only two hints
- **THEN** the tool's format check names the file and the missing section

#### Scenario: Setup step
- **WHEN** `steps/00-setup.md` has `kind: setup` and its four sections
- **THEN** it parses without Contrat, Prompt or Indices, and a missing Vue d'ensemble is reported

### Requirement: Same menu after a question
After answering a free question, the conductor SHALL re-display the menu of the current
screen.

#### Scenario: Question on the brief
- **WHEN** the participant types a question in the menu's free field
- **THEN** the conductor answers it and shows the same menu again

### Requirement: Solution policy
The conductor and the tutor SHALL give concepts, hints, pointers and explanations of the
participant's own gate feedback, and SHALL decline to give a solution, pointing to 🛟 Sauve-moi
with one hint.

#### Scenario: Asking for the skill text
- **WHEN** the participant asks « écris-moi le skill »
- **THEN** the reply declines, mentions 🛟 Sauve-moi, and gives one hint

### Requirement: Questions on sandbox files go to the tutor
Questions that need the participant's files SHALL be answered by the read-only `dojo-tutor`
subagent (`model: opus`). Concept questions SHALL be answered inline.

#### Scenario: Why did my gate fail
- **WHEN** the participant asks why their `tasks.md` failed
- **THEN** the answer comes from `dojo-tutor`, citing their file, without rewriting it for them

### Requirement: No access to solutions
The dojo session settings SHALL deny the conductor and its agents read access to the reference
solutions and the hidden acceptance suites. Only the dojo tool may read them, for rescue.

#### Scenario: Tutor tries to read a reference skill
- **WHEN** the tutor attempts to read `solutions/skills/`
- **THEN** the read is denied

### Requirement: Progressive hints
Each 🤔 request SHALL show the next of the step's three hints, then repeat the third.

#### Scenario: Fourth request
- **WHEN** hints 1 to 3 were already shown and 🤔 is chosen again
- **THEN** hint 3 is shown again

### Requirement: Gate result screen
After a gate, the result screen SHALL show each check (✓/✗ with message), the judge's good,
missing and tip lines, the stars, any new belt and achievements, and the next menu: on PASS,
next step, improve for ⭐⭐⭐ when below 3, and pause; on FAIL, re-gate, hint and rescue.

#### Scenario: PASS at two stars
- **WHEN** the gate passes with ⭐⭐
- **THEN** the menu offers 🚀 Étape suivante, ⭐ Améliorer pour la 3ᵉ étoile and ☕ Pause

### Requirement: End of available steps
When the participant passes the last available step, the dojo SHALL show an end screen with
their stars, belts and achievements.

#### Scenario: Demo completed
- **WHEN** the demo step passes and « Étape suivante » is chosen
- **THEN** the end screen is shown and `/dojo` keeps showing it on resume

### Requirement: Opus sessions
The dojo session settings SHALL set the model to Opus, register the statusline and the
SessionStart hook, allow the dojo tool and gate runner without prompts, and grant access to
`../sandbox`.

#### Scenario: Fresh dojo session
- **WHEN** `claude` starts in `dojo/`
- **THEN** it runs Opus, shows the dojo statusline, and the hook says to type `/dojo` (or where to resume)
