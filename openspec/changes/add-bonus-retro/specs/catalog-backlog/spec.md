# Spec Delta

## ADDED Requirements

### Requirement: Two tickets
The sandbox backlog SHALL hold exactly two tickets, `backlog/T1.md` (steps 1 to 4) and
`backlog/T2.md` (step 5). No ticket SHALL exist that no step uses.

#### Scenario: Backlog of a fresh sandbox
- **WHEN** a participant lists `backlog/` right after setup
- **THEN** it holds `T1.md` and `T2.md` only

## REMOVED Requirements

### Requirement: T3 relies on established conventions
**Reason**: T3 was the boss's ticket; the boss is dropped (2026-11-06) and the bonus retro uses
no ticket.
**Migration**: None for participants. The knowledge loop T3 showed (a plan reading
`.sdd/specs/`) is already the ⭐⭐⭐ of step 4.
