# Spec Delta

## MODIFIED Requirements

### Requirement: No planted trap revealed before its step
The app-and-tickets panel SHALL NOT name `scripts/release-notes.ts`, the release notes, any
consumer of `GET /services`, or a risk or difficulty of any ticket. Ticket lines SHALL give only
the ticket's subject, so that step 5 can still reveal T2's missed consumer.

#### Scenario: T2 line
- **WHEN** the participant reads T2's line on the app-and-tickets panel
- **THEN** it gives the subject of the ticket (the format of `GET /services`) and contains neither `release`, `script` nor `risque`
