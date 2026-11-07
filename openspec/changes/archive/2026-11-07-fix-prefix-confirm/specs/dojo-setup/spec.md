## MODIFIED Requirements

### Requirement: Prefix choice
Before any file operation, the participant SHALL choose a factory prefix. The prefix panel SHALL
offer the initials derived from the git user name as a button when there is a git user name, and
always an input field with a « ✅ Valider » button for any other prefix. A prefix SHALL be 2 to 6
lowercase letters or digits, start with a letter, and not be `ref`.

#### Scenario: Suggested initials
- **WHEN** `git config user.name` is « Dmytro Podyachiy »
- **THEN** the prefix panel offers a `dp` button, an input field and « ✅ Valider »

#### Scenario: No git user name
- **WHEN** `git config user.name` is empty
- **THEN** the prefix panel offers an input field, « ✅ Valider » and ↩️ Retour, and no initials
  button

#### Scenario: Invalid prefix typed
- **WHEN** the participant types `DP-1` in the input field
- **THEN** the band explains the rule in one line on the same panel, and nothing is created
