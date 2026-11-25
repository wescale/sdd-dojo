# dojo-conductor Specification

## Purpose
The `/dojo` guide in Terminal 1: one command that resumes the journey, shows each step's brief,
offers every next action as a menu, answers questions without giving solutions, and dispatches
gates, hints and rescue.

## Requirements

### Requirement: Screens identical for everyone
Screen content SHALL be produced by the dojo tool from the step files and the progress file, as
a panel the band draws as is. The model SHALL never print or reword a screen. Participant-facing
text SHALL be in French. Prompts to paste SHALL be in French too, with the participant's prefix
filled in. Screens SHALL be identical for every participant in the same mode (host or Docker): the
only mode-dependent text is how to open a terminal, filled in by the dojo tool.

#### Scenario: Prefix in the seed prompt
- **WHEN** a participant with prefix `dp` views a brief whose seed names `{prefix}-note`
- **THEN** the prompt in the 📖 Brief tab and the copied prompt name `dp-note`

#### Scenario: Same screen in both modes but one line
- **WHEN** the step 1 brief is rendered once in host mode and once in Docker mode for the same progress
- **THEN** the two panels differ only in the text that says how to open terminal 2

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

### Requirement: Questions on sandbox files go to the tutor
Questions that need the participant's files SHALL be answered by the read-only `dojo-tutor`
subagent (`model: opus`), whether or not they were typed after `/dojo`. Concept questions SHALL be
answered inline, in at most 10 lines.

#### Scenario: Why did my gate fail
- **WHEN** the participant types « pourquoi mon tasks.md est refusé ? » in the prompt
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
After a gate, the result panel SHALL show each check (✓/✗ with message), the stars and any new
belt, what the judge says the next star misses as ✗ lines, the judge's good and tip lines, any
new achievement, and the next buttons: on PASS, next step and improve when below ⭐⭐⭐; on FAIL,
re-gate, hint and rescue. No screen SHALL offer a pause button. The result panel SHALL NOT show
the text of a step's `## Améliorer` section: only ⭐ Améliorer shows it.

#### Scenario: PASS at two stars
- **WHEN** the gate passes with ⭐⭐
- **THEN** the buttons offer ➡️ Étape suivante and ⭐ Améliorer

#### Scenario: PASS at one star with Améliorer texts
- **WHEN** gate 02 passes with ⭐
- **THEN** the result panel shows neither the `### ⭐⭐` nor the `### ⭐⭐⭐` text, and ⭐ Améliorer shows the `### ⭐⭐` then the `### ⭐⭐⭐` text, with ↩️ Retour back to the result

#### Scenario: PASS at two stars with Améliorer texts
- **WHEN** gate 02 passes with ⭐⭐
- **THEN** the result panel does not show the `### ⭐⭐⭐` text, and ⭐ Améliorer shows it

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

### Requirement: Opus sessions
The dojo session settings SHALL set the model to Opus, register the statusline and the
SessionStart hook, allow the dojo tool and gate runner without prompts, and grant access to
`../sandbox`. The dojo folder SHALL carry the band mod and the conductor's rules so that a session
started in `dojo/` has both.

#### Scenario: Fresh dojo session
- **WHEN** `claude` starts in `dojo/`
- **THEN** it runs Opus, shows the dojo statusline and the band, and the hook says where to resume

### Requirement: Band as the entry point
`/dojo` SHALL be the only command a participant needs to know. Every next action SHALL be offered
as a button in the dojo band (see dojo-band); no dojo screen SHALL use a question dialog. `/dojo`
with no argument SHALL refresh the band on the current screen and say one short line. With no
journey yet, the band SHALL show step 0's welcome panel.

#### Scenario: Step menu
- **WHEN** a step brief is shown
- **THEN** the band's buttons offer ✅ Vérifier, 🤔 Indice and 🛟 Sauve-moi

#### Scenario: No journey yet
- **WHEN** `/dojo` is typed and no progress file exists
- **THEN** the band shows the welcome panel of step 0, not the demo instructions

#### Scenario: No dialog
- **WHEN** any dojo screen of steps 0 and 1 is shown
- **THEN** no `AskUserQuestion` dialog opens

### Requirement: Questions in the prompt
The participant SHALL ask questions by typing them in the prompt. The answer SHALL be short, SHALL
not reprint the screen, and SHALL leave the band on the same screen. The 🧭 Déroulement tab of a
step brief SHALL say that questions are typed in the prompt.

#### Scenario: Question on the brief
- **WHEN** the participant types « c'est quoi un scénario WHEN/THEN ? » while the step 1 brief is shown
- **THEN** the answer is inline, and the band still shows the step 1 brief with the same buttons

### Requirement: Agent actions through /dojo
`/dojo gate` SHALL run the gate flow (the `dojo-gate` agent, then recording the result with the
dojo tool) and `/dojo compare` SHALL run the rescue comparison with `dojo-tutor`. Each SHALL end
with the band redrawn on the resulting screen and at most one line of text. `/dojo check` and
`/dojo doctor` SHALL run the facilitator's safety net (see `dojo-safety-net`): the conductor
relays the agent's answer as is in the chat and leaves the band unchanged.

#### Scenario: Gate from the band
- **WHEN** ✅ Vérifier is pressed on step 1
- **THEN** `/dojo gate` runs once, and the band shows the gate 01 result panel when it ends

#### Scenario: Safety net from the prompt
- **WHEN** the facilitator types `/dojo check` in Terminal 1
- **THEN** the conductor relays the check's answer in the chat and the band keeps its screen
