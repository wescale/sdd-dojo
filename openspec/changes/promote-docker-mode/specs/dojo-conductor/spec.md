# Spec Delta

## MODIFIED Requirements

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
