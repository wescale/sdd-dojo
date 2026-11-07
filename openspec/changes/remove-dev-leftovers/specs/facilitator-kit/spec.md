# Spec Delta

## MODIFIED Requirements

### Requirement: Minimal facilitator notes
`dojo/facilitator/notes.md` SHALL be one page in French with five short parts: the 2-hour agenda
(intro, hands-on, wrap-up), the deck's link, what to check before the session (repository access,
seat type and usage limits on the Teams plan, Claude Code version with the band, skill-creator
installed, Opus), what to watch during the hands-on (steps 2 and 3 are the likely rescue points,
🛟 keeps everyone moving), and the wrap-up points.

#### Scenario: Notes stay short
- **WHEN** the facilitator opens `dojo/facilitator/notes.md`
- **THEN** it holds the five parts, about one printed page, and no dry-run checklist

#### Scenario: Deck link
- **WHEN** the facilitator needs the slides
- **THEN** `notes.md` gives the deck's claude.ai link

#### Scenario: No design doc pointer
- **WHEN** the facilitator reads `notes.md`
- **THEN** it does not send them to a design document outside the repository's README and specs
