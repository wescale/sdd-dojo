# dojo-step-retro Specification

## Purpose
The dojo's bonus step, Retro: after the last checked step, the participant builds a `<p>-retro`
skill that turns the corrections they made in one sandbox session into changes to their own
`<p>-*` skills. It is an idea to try on their own, never checked or scored.

## Requirements

### Requirement: Retro brief
The dojo SHALL have a bonus step file `steps/06-retro.md` (`bonus: true`, belt ★, skill `retro`,
no ticket) with the French sections Objectif, Prompt, À faire, Indices (three) and `## Bandeau`
(`### Déroulement`, `### Brief`). It SHALL have no `## Contrat` and no `## Améliorer`.

#### Scenario: Bonus brief after step 5
- **WHEN** a participant with prefix `dp` passes step 5 and presses ➡️ Étape suivante
- **THEN** the band shows the Retro brief, its header says « bonus » instead of « étape N/5 », and the Déroulement tab starts with « Tu construis `dp-retro` : … », then ① to ⑤

#### Scenario: Nothing checked on screen
- **WHEN** the Retro brief is shown
- **THEN** it has no « Ce que le gate vérifiera » block, and the Brief tab gives the goal line and says the bonus is not scored

### Requirement: Seed retro prompt
The Prompt SHALL ask skill-creator for a `<p>-retro` skill that the participant runs by hand at
the end of a sandbox session. On the current session, it lists each correction they had to make,
traces it to the `<p>-*` skill or agent that let it through, and proposes one change per
correction. It applies nothing until they pick, and the prompt ends with the « Mes ajouts » line.

#### Scenario: What the seed asks for
- **WHEN** the author reads the Retro prompt
- **THEN** it names `{prefix}-retro`, the current session, corrections, the `{prefix}-*` skills and agents in `.claude/`, one proposed change per correction, and « rien n'est appliqué avant mon choix »

#### Scenario: Runs only when asked
- **WHEN** the seed is followed
- **THEN** the skill's frontmatter keeps the model from starting it on its own (`disable-model-invocation: true`)

### Requirement: Retro loop
The À faire and the Déroulement SHALL describe one loop: build `<p>-retro` with skill-creator,
restart `claude`, use the factory on real work in that session and correct it where it goes
wrong, run `/<p>-retro` in the same session and pick the changes to apply, then restart and run
the corrected skill again to see the difference.

#### Scenario: Corrections in the same session
- **WHEN** a participant follows ① to ⑤
- **THEN** `/dp-retro` runs in the session where they made the corrections, not in a fresh one

### Requirement: Sources cited
The Objectif SHALL say the idea comes from a production factory's retro (the one shown at the
wrap-up) and cite Matt Pocock's `retro` skill by its URL
(https://github.com/mattpocock/skills/tree/main/skills/engineering/retro). The band SHALL show the
URL on a line of its own at the end of the Déroulement tab.

#### Scenario: Reference on the band
- **WHEN** the Déroulement tab of the Retro brief is shown
- **THEN** its last line is the URL of Matt Pocock's `retro` skill

### Requirement: Unchecked bonus
The Retro step SHALL have no gate, rubric, judge, stars, rescue, evals or reference skill. Its
menu SHALL offer only 🏁 Terminer le parcours, 🤔 Indice and 📜 Consigne, and the dojo SHALL
refuse a gate run on it.

#### Scenario: No check button
- **WHEN** the Retro brief is shown
- **THEN** the buttons are 🏁 Terminer le parcours, 🤔 Indice and 📜 Consigne, with no ✅ Vérifier and no 🛟 Sauve-moi

#### Scenario: Gate refused
- **WHEN** `/dojo gate` is typed on the Retro step
- **THEN** the dojo answers that the bonus is not checked, and nothing is recorded

#### Scenario: Finishing
- **WHEN** the participant presses 🏁 Terminer le parcours
- **THEN** the end screen is shown, and `/dojo` keeps showing it on resume

### Requirement: Hints toward a first retro
The three hints SHALL lead from building the skill to a first useful report, without naming a
concrete rule for the participant's factory: what counts as a correction, how to trace it to the
skill that ran, and how to keep the change small and checked before applying it.

#### Scenario: No solution in the hints
- **WHEN** the author reads the three Retro hints
- **THEN** none of them gives a rule to add to a `<p>-*` skill, nor a full retro skill text
