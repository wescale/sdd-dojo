# Spec Delta

## MODIFIED Requirements

### Requirement: Belts
Passing or rescuing a step SHALL award the belt declared by that step. A bonus step SHALL never
change the belt.

#### Scenario: First pass
- **WHEN** the plan step passes for the first time
- **THEN** the participant's belt becomes 🟡

#### Scenario: Belt after the bonus
- **WHEN** the participant passed step 5 and finished the bonus
- **THEN** the belt is still 🟤 on the band, the statusline and the end screen

### Requirement: Data-driven achievements
Achievements SHALL be declared in `achievements.json` (id, icon, French title and description,
named condition), awarded at most once, and announced on the result screen that earned them. The
generic conditions are: first gate passed, a step upgraded from ⭐⭐ to ⭐⭐⭐ by re-gating,
every step passed without hint or rescue, and every step passed. « Every step » SHALL mean every
checked step: a bonus step never counts, and hints read on it never cost 🧘 Sans filet.

#### Scenario: Premier sang
- **WHEN** the first gate of the journey passes
- **THEN** 🩸 « Premier sang » is added and shown on that result screen, and never again

#### Scenario: Forgeron
- **WHEN** the current step goes from ⭐⭐ to ⭐⭐⭐ on a re-gate
- **THEN** ♻️ « Forgeron » is awarded

#### Scenario: Black belt before the bonus
- **WHEN** steps 1 to 5 are passed and the bonus step is still ahead
- **THEN** 🥋 « Ceinture noire » is awarded on step 5's result screen
