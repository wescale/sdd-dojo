# Spec Delta

## MODIFIED Requirements

### Requirement: Agent actions through /dojo
`/dojo gate` SHALL run the gate flow (the `dojo-gate` agent, then recording the result with the
dojo tool) and `/dojo compare` SHALL run the rescue comparison with `dojo-tutor`. Each SHALL end
with the band redrawn on the resulting screen and at most one line of text. `/dojo check` and
`/dojo doctor` SHALL run the facilitator's safety net (see `dojo-safety-net`): the conductor
relays the agent's answer as is in the chat and leaves the band unchanged.

#### Scenario: Gate from the band
- **WHEN** ✅ Vérifier is pressed on step 1
- **THEN** `/dojo gate` runs once, and the band shows the gate 01 result panel when it ends

#### Scenario: Safety net from the prompt
- **WHEN** the facilitator types `/dojo check` in Terminal 1
- **THEN** the conductor relays the check's answer in the chat and the band keeps its screen
