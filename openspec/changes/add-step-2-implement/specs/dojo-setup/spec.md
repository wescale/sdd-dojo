# Spec Delta

## ADDED Requirements

### Requirement: Factory kept out of the app's history
The sandbox template SHALL make git ignore `.claude/skills/` and `.claude/agents/`, so the
participant's factory is never committed with the app, and resetting the app's files never
removes a skill or an agent.

#### Scenario: Skill after setup
- **WHEN** the participant creates `.claude/skills/dp-plan/SKILL.md` in a fresh sandbox
- **THEN** `git status --short` does not list it, and `git clean -fd` leaves it in place
