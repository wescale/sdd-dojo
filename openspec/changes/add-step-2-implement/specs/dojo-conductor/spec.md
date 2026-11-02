# Spec Delta

## MODIFIED Requirements

### Requirement: Step file format
Each step SHALL be described by one file with frontmatter (step, title, belt, minutes) and the
sections Objectif, Contrat, Prompt, À faire and Indices (exactly three). A phase step MAY add an
`## Améliorer` section with a `### ⭐⭐` and a `### ⭐⭐⭐` text, and a `freeze: true` frontmatter
key that freezes the plan before its brief. A setup step
(`kind: setup`) SHALL instead have the sections Bienvenue, Installation, Vue d'ensemble and
Comment ça marche. A malformed step file SHALL be reported by the tool, not rendered partially.

#### Scenario: Missing hint
- **WHEN** a step file has only two hints
- **THEN** the tool's format check names the file and the missing section

#### Scenario: Setup step
- **WHEN** `steps/00-setup.md` has `kind: setup` and its four sections
- **THEN** it parses without Contrat, Prompt or Indices, and a missing Vue d'ensemble is reported

#### Scenario: Améliorer without the three-star text
- **WHEN** a step file has `## Améliorer` with only `### ⭐⭐`
- **THEN** the tool's format check names the file and the missing `### ⭐⭐⭐`

#### Scenario: Step without Améliorer
- **WHEN** `steps/01-plan.md` has no `## Améliorer` section
- **THEN** it parses, and its result and improve panels are unchanged

### Requirement: Gate result screen
After a gate, the result panel SHALL show each check (✓/✗ with message), the judge's good,
missing and tip lines, the stars, any new belt and achievements, and the next buttons: on PASS,
next step and improve for ⭐⭐⭐ when below 3; on FAIL, re-gate, hint and rescue. No screen SHALL
offer a pause button: the participant just stops, and the band shows the screen as left. On a
PASS below ⭐⭐⭐ for a step with an `## Améliorer` section, it SHALL also show that section's text
for the next star; the ⭐ Améliorer panel SHALL show every text from the next star on.

#### Scenario: PASS at two stars
- **WHEN** the gate passes with ⭐⭐
- **THEN** the buttons offer ➡️ Étape suivante and ⭐ Améliorer

#### Scenario: PASS at one star with Améliorer texts
- **WHEN** gate 02 passes with ⭐
- **THEN** the result panel shows the `### ⭐⭐` text, and ⭐ Améliorer shows the `### ⭐⭐` then the `### ⭐⭐⭐` text
