# Spec Delta

## MODIFIED Requirements

### Requirement: Step file format
Each step SHALL be described by one file with frontmatter (step, title, belt, minutes) and the
sections Objectif, Contrat, Prompt, À faire and Indices (exactly three). A phase step MAY add an
`## Améliorer` section (a `### ⭐⭐` and a `### ⭐⭐⭐` text) and a `freeze: true` key that commits
the sandbox before its brief, with a commit subject set per step (`dojo: plan T1` at step 2,
`dojo: implement T1` at step 3, `dojo: review T1` at step 4), and enables 🔄 Rejouer to that
commit. A phase step's
`## Bandeau` `### Déroulement` SHALL open with one sentence saying which skill the step builds
and what it does, before the lines ①–⑤. A setup step
(`kind: setup`) SHALL instead have the sections Bienvenue, Installation, Vue d'ensemble and
Comment ça marche. A bonus step (`bonus: true`) MAY omit `## Contrat` and the contract lines of
`### Brief`. The tool SHALL report a malformed step file.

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

#### Scenario: What the step builds
- **WHEN** a participant with prefix `dp` opens the step 3 brief
- **THEN** the Déroulement tab starts with « Tu construis `dp-review` : … », then ①

#### Scenario: Freeze subject per step
- **WHEN** steps 2, 3 and 4 have `freeze: true`
- **THEN** entering step 2 offers to commit `dojo: plan T1`, step 3 `dojo: implement T1`, and step 4 `dojo: review T1`

#### Scenario: Bonus step without a contract
- **WHEN** `steps/06-retro.md` has `bonus: true` and no `## Contrat`
- **THEN** it parses, while a step without `bonus: true` and without `## Contrat` is reported as malformed

### Requirement: End of available steps
When the participant passes the last checked step, the dojo SHALL lead to the end screen with
their stars, belts and achievements, through the bonus steps that follow it, if any. A bonus step
SHALL be left with 🏁 Terminer le parcours, without a gate; the end screen SHALL list only the
checked steps on the score card.

#### Scenario: Demo completed
- **WHEN** the demo step passes and « Étape suivante » is chosen
- **THEN** the end screen is shown and `/dojo` keeps showing it on resume

#### Scenario: Through the bonus
- **WHEN** step 5 passes and ➡️ Étape suivante is chosen
- **THEN** the bonus brief is shown, and 🏁 Terminer le parcours shows the end screen with steps 1 to 5 on the score card and no bonus row
