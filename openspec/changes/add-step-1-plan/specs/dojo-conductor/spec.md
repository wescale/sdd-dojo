# Spec Delta

## MODIFIED Requirements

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
