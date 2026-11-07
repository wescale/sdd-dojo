## MODIFIED Requirements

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

## ADDED Requirements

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
