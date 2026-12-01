# Spec Delta

## MODIFIED Requirements

### Requirement: Docker mode is a supported mode
Docker mode SHALL be a supported way to play, at the same level as host mode, with no
experimental or at-your-own-risk wording. It SHALL need only Docker and a Claude plan that gives
Claude Code with Opus, the same plans as host mode: no Node, no Claude Code, no skill-creator
install, and no shell script to run.

#### Scenario: Docker only
- **WHEN** a participant with Docker and no Node runs the README's Docker commands
- **THEN** terminal 1 reaches the login, then the welcome panel

#### Scenario: No experimental wording
- **WHEN** a participant reads the README or any dojo panel
- **THEN** nothing calls Docker mode experimental or at their own risk

#### Scenario: Same plans as host mode
- **WHEN** a participant compares the prerequisites of the two modes
- **THEN** both accept the same Claude plans
