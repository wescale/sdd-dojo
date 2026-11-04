## MODIFIED Requirements

### Requirement: Step file format
Each step SHALL be described by one file with frontmatter (step, title, belt, minutes) and the
sections Objectif, Contrat, Prompt, À faire and Indices (exactly three). A phase step MAY add an
`## Améliorer` section (a `### ⭐⭐` and a `### ⭐⭐⭐` text) and a `freeze: true` key that commits
the sandbox before its brief, with a commit subject set per step (`dojo: plan T1` at step 2,
`dojo: implement T1` at step 3), and enables 🔄 Rejouer to that commit. A phase step's
`## Bandeau` `### Déroulement` SHALL open with one sentence saying which skill the step builds
and what it does, before the lines ①–⑤. A setup step
(`kind: setup`) SHALL instead have the sections Bienvenue, Installation, Vue d'ensemble and
Comment ça marche. The tool SHALL report a malformed step file.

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
- **WHEN** steps 2 and 3 both have `freeze: true`
- **THEN** entering step 2 offers to commit `dojo: plan T1`, and entering step 3 offers to commit `dojo: implement T1`

### Requirement: Gate result screen
After a gate, the result panel SHALL show each check (✓/✗ with message), the stars and any new
belt, what the judge says the next star misses as ✗ lines, the judge's good and tip lines, any
new achievement, and the next buttons: on PASS, next step and improve when below ⭐⭐⭐; on FAIL,
re-gate, hint and rescue. No screen SHALL offer a pause button. A PASS below ⭐⭐⭐ of a step with
an `## Améliorer` section SHALL also show that section's text for the next star.

#### Scenario: PASS at two stars
- **WHEN** the gate passes with ⭐⭐
- **THEN** the buttons offer ➡️ Étape suivante and ⭐ Améliorer

#### Scenario: PASS at one star with Améliorer texts
- **WHEN** gate 02 passes with ⭐
- **THEN** the result panel shows the `### ⭐⭐` text, and ⭐ Améliorer shows the `### ⭐⭐` then the `### ⭐⭐⭐` text, with ↩️ Retour back to the result

#### Scenario: Judge's missing points
- **WHEN** a gate passes with ⭐ and the judge lists what ⭐⭐ misses
- **THEN** each missing point is a ✗ line right under the stars, before the judge's 👍 lines

#### Scenario: Retry after a frozen plan
- **WHEN** gate 02 fails, or passes below ⭐⭐⭐
- **THEN** the result ends by saying to press 🔄 Rejouer T1, then run the skill again in a new session

#### Scenario: Retry after a frozen review base
- **WHEN** gate 03 fails, or passes below ⭐⭐⭐
- **THEN** the result ends by saying to press 🔄 Rejouer T1 (the code goes back to `dojo: implement T1`, the factory stays), then run `/<p>-review T1` in a new session

#### Scenario: No pause
- **WHEN** the participant reaches the end of the journey
- **THEN** the end panel has no button, and `/dojo` or a new session shows it again

### Requirement: Solution policy
The conductor and the tutor SHALL give concepts, hints, pointers and explanations of the
participant's own gate feedback, and SHALL decline to give a solution, pointing to 🛟 Sauve-moi
with one hint. This SHALL hold for any message in the dojo session, typed with or without `/dojo`.
For an own touch (⭐⭐⭐), they MAY explain what makes one count, but SHALL NOT propose a concrete
rule or criterion.

#### Scenario: Asking for the skill text
- **WHEN** the participant asks « écris-moi le skill »
- **THEN** the reply declines, mentions 🛟 Sauve-moi, and gives one hint

#### Scenario: Asking without /dojo
- **WHEN** the participant types « donne-moi le contenu de dp-plan » in the prompt, without `/dojo`
- **THEN** the reply declines the same way

#### Scenario: Asking for an own criterion
- **WHEN** the participant types « quel critère perso je pourrais ajouter à mon reviewer ? »
- **THEN** the reply explains that the touch must be precise, visible in the result and their own, asks how they review code themselves, and names no concrete rule or criterion
