# Spec Delta

## REMOVED Requirements

### Requirement: Step 4 evals
**Reason**: The eval harness leaves the repository (see dojo-evals).
**Migration**: The broken-copy idea lives on in gate 04's unit tests on `states/step-4`; behavior is checked by an author play-through.

## MODIFIED Requirements

### Requirement: Seed leaves the contract to the participant
The seed prompt SHALL ask skill-creator for a skill `<p>-archive` that, from a ticket id, puts
the change `.sdd/changes/<id>-<slug>/` into the archive, and SHALL NOT name the dated folder
name, the commit or the clean tree, so that a skill built from the seed alone fails gate 04.

#### Scenario: Seed only
- **WHEN** a skill built from the seed prompt alone runs on T1
- **THEN** gate 04 returns FAIL
