# Spec Delta

## MODIFIED Requirements

### Requirement: Snapshot applied and committed
Rescue SHALL apply `states/step-N` over the sandbox (keeping `.git`, `.claude`, `node_modules`,
`.mine` and the `.gitkeep` placeholder) and commit the result, so the next step starts from a
known-good state.

#### Scenario: Gate after rescue
- **WHEN** step N has been rescued
- **THEN** the step-N gate script passes on the sandbox and `git status` is clean

#### Scenario: Placeholder left in place
- **WHEN** step N is rescued in a sandbox that holds `.gitkeep`
- **THEN** `.gitkeep` is still at the sandbox root and is not under `.mine/`
