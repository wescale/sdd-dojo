# dojo-band Specification

## Purpose
The dojo's screen in Terminal 1: a band above the prompt, drawn by a Claude Code mod from what the
dojo tool writes, that shows where the participant is and offers every next action as a button,
without relying on the model to print anything.

## Requirements

### Requirement: Band always visible
In a dojo session, the band SHALL be drawn above the prompt from the first screen on, and SHALL
stay drawn while the model works. It SHALL never depend on the model printing a screen. With no
journey yet, it SHALL show the welcome panel.

#### Scenario: Fresh dojo session
- **WHEN** `claude` starts in `dojo/` with no progress file
- **THEN** the band shows the welcome panel before anything is typed

#### Scenario: Model working
- **WHEN** a gate runs through `/dojo gate`
- **THEN** the band stays drawn, says the gate is running, and its tabs still respond

### Requirement: Band layout
The band SHALL be framed, with the current step's title in the frame (for example
« ÉTAPE 1/6 · PLAN · dp-plan »), then a row of three tabs, the tab's content, the menu buttons,
and a last line that is the same on every tab: prefix, belt, step name and number, total stars
and achievement count. Its height SHALL follow its content; a panel SHALL fit in 14 rows, frame
included, and a taller content SHALL scroll inside the band. All text SHALL be in French.

#### Scenario: Step 1 brief
- **WHEN** participant `dp` is on step 1 with no attempt yet
- **THEN** the frame reads « ÉTAPE 1/6 · PLAN · dp-plan » (with the real number of steps) and the last line reads `🥋 dp │ ⚪ Plan 1/N │ ⭐ 0 │ 🏆 0`

#### Scenario: Every panel fits
- **WHEN** the panels of every screen of steps 0 and 1 are rendered for review
- **THEN** none is taller than 14 rows on any tab

### Requirement: Three tabs
The band SHALL offer the tabs 🧭 Déroulement, 📖 Brief and 📊 Progression, switched by a click or by the
keys 1, 2 and 3 once the band has the focus. Déroulement SHALL show what to do now, or the result
just obtained (gate checks, hint, rescue plan). Brief SHALL show the step's goal and contract, and
the prompt to paste when the step has one. Progression SHALL show attempts, hints used, time on the
step, stars, belts and achievements so far, and every step with its stars; no menu button opens a
separate progress screen. A new screen SHALL open on Déroulement.

#### Scenario: Switch to the brief after a FAIL
- **WHEN** the gate 01 result is shown and the participant presses 2
- **THEN** the band shows the step 1 goal and contract, and the menu and last line are unchanged

### Requirement: Menu as buttons
Every next action SHALL be a button in the band, with a one-letter hotkey, in the order the
dojo tool gives. No dojo screen SHALL use a question dialog. Actions that only read or write the
dojo's own state SHALL run without a model turn and redraw the band when done. The gate and the
rescue comparison SHALL run through `/dojo`, because they dispatch agents.

#### Scenario: Hint without the model
- **WHEN** the participant presses 🤔 Indice on step 1
- **THEN** the band shows hint 1 in Déroulement within a few seconds, and no message is sent to the model

#### Scenario: Gate through the conductor
- **WHEN** the participant presses ✅ Vérifier
- **THEN** `/dojo gate` runs, and the band shows the gate result once the turn ends

### Requirement: Input field
Where the dojo asks for a value (the prefix), the band SHALL show an input field next to the
suggested choices, with a « ✅ Valider » button on the same row. Enter in the field and a press on
« ✅ Valider » SHALL both submit what the field holds, trimmed. A press with an empty field SHALL
run nothing and SHALL say in one line to type the value first. A submitted value SHALL be checked
by the dojo tool; a refused value SHALL keep the same panel with one line saying why. The row
SHALL fit in the band's width.

#### Scenario: Typed prefix refused
- **WHEN** the participant types `DP-1` in the prefix field
- **THEN** the band keeps the prefix panel with the prefix rule in one line, and nothing is created

#### Scenario: Prefix confirmed with the button
- **WHEN** the participant types `dmy` in the prefix field and presses « ✅ Valider »
- **THEN** the dojo tool checks `dmy`, as it does for Enter

#### Scenario: Button pressed on an empty field
- **WHEN** the participant presses « ✅ Valider » with nothing typed
- **THEN** no tool runs, and the band says in one line to type the prefix first

### Requirement: Copy the prompt to paste
When a step has a prompt to paste, the band SHALL offer 📋 Copier le prompt, which puts the prompt,
with the participant's prefix filled in and its line breaks kept, on the clipboard. The dojo tool
SHALL also write that prompt to `.dojo/prompts/step-N.txt`. When the copy fails, the band SHALL
switch to a 📋 Prompt view that shows the whole prompt, one line per line, and the file's path.
The message after a copy SHALL name that file too, for terminals that accept the copy but do
nothing with it.

#### Scenario: Copy works
- **WHEN** the participant presses 📋 Copier le prompt on step 1 in a terminal with a clipboard
- **THEN** pasting gives the five lines of the step 1 prompt with `dp-plan`, and a message names `.dojo/prompts/step-1.txt`

#### Scenario: No clipboard
- **WHEN** the copy reports that no clipboard took the text
- **THEN** the band shows the 📋 Prompt view with the prompt and the file path

### Requirement: Busy state
While an action runs, the band SHALL say so on its last line (for example « ⏳ J'installe ton
sandbox… (≈ 1 min) » during setup, « ⚖ Gate en cours… » during a gate) and SHALL not start a second
action from a button press.

#### Scenario: Double press during setup
- **WHEN** the participant presses ✅ Vas-y twice during setup
- **THEN** the setup runs once

### Requirement: Content from the dojo tool
The band SHALL draw only what the dojo tool wrote for the current screen: title, tab contents,
buttons with their actions, the input field, the prompt to copy and the last line. It SHALL
compute no score, star, belt or hint itself. It SHALL redraw when the session starts, after each
action it ran, and when a model turn ends. If the tool's output is missing or unreadable, the band
SHALL show one line saying to type `/dojo`.

#### Scenario: Resume after a restart
- **WHEN** the participant quits `claude` on the gate 01 result and starts it again in `dojo/`
- **THEN** the band shows the same gate 01 result panel

#### Scenario: Panel unreadable
- **WHEN** `.dojo/panel.json` is not valid JSON
- **THEN** the band shows a single line inviting the participant to type `/dojo`

### Requirement: Loaded with the dojo
The band SHALL be part of the dojo folder and SHALL load in a `claude` session started in `dojo/`
with no install step beyond the README's. The README SHALL name the minimum Claude Code version and
say that the dojo needs a terminal (the desktop app is not supported). The SessionStart message
SHALL say what to do if no band is shown. In Docker mode, where the Claude Code version is fixed by
the image, that message SHALL NOT tell the participant to update Claude Code.

#### Scenario: No band shown
- **WHEN** a participant's Claude Code is older than the minimum version
- **THEN** the SessionStart message tells them to update Claude Code, and the README says the same

#### Scenario: No band shown in Docker mode
- **WHEN** a dojo session starts in Docker mode
- **THEN** the SessionStart message says to restart claude from `dojo/` in a terminal and `/dojo` to show the band, and does not mention updating Claude Code

### Requirement: Lines wrapped to the terminal
The dojo tool SHALL write each panel line unwrapped, one paragraph or item per line, and the band
SHALL wrap it to the terminal's width at render time, its next lines under the first word (a
check mark, a bullet or a number). A step's `## Améliorer` texts SHALL keep each paragraph and
each item on one line. The text gallery (`screens`) SHALL wrap lines as an 80-column terminal
would.

#### Scenario: Narrow terminal
- **WHEN** a judge line « ✗ Ton skill fait la revue lui-même dans son propre contexte au lieu de la confier à un subagent indépendant. » is shown in a band 50 columns wide
- **THEN** it wraps into three lines, the second and third under the text after « ✗ », with no line broken twice

### Requirement: Mouse in the band
The band's tabs and buttons SHALL answer a mouse click in Terminal 1 without the participant
changing their own Claude Code settings. The dojo's project settings SHALL select the renderer
that reports clicks, and the README SHALL say so and how to opt out for one launch. Terminal 2
(the sandbox) SHALL keep the participant's own renderer.

#### Scenario: Participant without fullscreen in their settings
- **WHEN** `claude` starts in `dojo/` for a participant whose user settings have no `tui` key
- **THEN** the band's buttons answer a click

#### Scenario: Sandbox untouched
- **WHEN** the participant starts `claude` in `sandbox/`
- **THEN** the renderer is the one the participant's own settings pick
