# Spec Delta

## MODIFIED Requirements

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
