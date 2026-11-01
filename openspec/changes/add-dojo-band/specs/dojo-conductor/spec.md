# Spec Delta

## MODIFIED Requirements

### Requirement: Screens identical for everyone
Screen content SHALL be produced by the dojo tool from the step files and the progress file, as
a panel the band draws as is. The model SHALL never print or reword a screen. Participant-facing
text SHALL be in French. Prompts to paste SHALL be in French too, with the participant's prefix
filled in.

#### Scenario: Prefix in the seed prompt
- **WHEN** a participant with prefix `dp` views a brief whose seed names `{prefix}-note`
- **THEN** the prompt in the 📖 Brief tab and the copied prompt name `dp-note`

### Requirement: Solution policy
The conductor and the tutor SHALL give concepts, hints, pointers and explanations of the
participant's own gate feedback, and SHALL decline to give a solution, pointing to 🛟 Sauve-moi
with one hint. This SHALL hold for any message in the dojo session, typed with or without `/dojo`.

#### Scenario: Asking for the skill text
- **WHEN** the participant asks « écris-moi le skill »
- **THEN** the reply declines, mentions 🛟 Sauve-moi, and gives one hint

#### Scenario: Asking without /dojo
- **WHEN** the participant types « donne-moi le contenu de dp-plan » in the prompt, without `/dojo`
- **THEN** the reply declines the same way

### Requirement: Questions on sandbox files go to the tutor
Questions that need the participant's files SHALL be answered by the read-only `dojo-tutor`
subagent (`model: opus`), whether or not they were typed after `/dojo`. Concept questions SHALL be
answered inline, in at most 10 lines.

#### Scenario: Why did my gate fail
- **WHEN** the participant types « pourquoi mon tasks.md est refusé ? » in the prompt
- **THEN** the answer comes from `dojo-tutor`, citing their file, without rewriting it for them

### Requirement: Gate result screen
After a gate, the result panel SHALL show each check (✓/✗ with message), the judge's good,
missing and tip lines, the stars, any new belt and achievements, and the next buttons: on PASS,
next step, improve for ⭐⭐⭐ when below 3, and pause; on FAIL, re-gate, hint and rescue.

#### Scenario: PASS at two stars
- **WHEN** the gate passes with ⭐⭐
- **THEN** the buttons offer ➡️ Étape suivante, ⭐ Améliorer and ☕ Pause

### Requirement: Opus sessions
The dojo session settings SHALL set the model to Opus, register the statusline and the
SessionStart hook, allow the dojo tool and gate runner without prompts, and grant access to
`../sandbox`. The dojo folder SHALL carry the band mod and the conductor's rules so that a session
started in `dojo/` has both.

#### Scenario: Fresh dojo session
- **WHEN** `claude` starts in `dojo/`
- **THEN** it runs Opus, shows the dojo statusline and the band, and the hook says where to resume

## REMOVED Requirements

### Requirement: Single entry point
**Reason**: Its menus were `AskUserQuestion` dialogs with a free field, which hide the band and
were not reliably preceded by the screen.
**Migration**: See Requirement: Band as the entry point; the prefix is typed in the band's input
field (dojo-setup, Prefix choice).

### Requirement: Same menu after a question
**Reason**: Menus are band buttons, which stay drawn while the model answers; there is no menu to
show again.
**Migration**: Questions are typed in the prompt (see Requirement: Questions in the prompt).

## ADDED Requirements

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
with the band redrawn on the resulting screen and at most one line of text.

#### Scenario: Gate from the band
- **WHEN** ✅ Vérifier is pressed on step 1
- **THEN** `/dojo gate` runs once, and the band shows the gate 01 result panel when it ends
