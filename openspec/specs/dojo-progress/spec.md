# dojo-progress Specification

## Purpose
Keeps each participant's journey on disk (current step and screen, stars, belts, hints,
achievements) so `/dojo` resumes after `/clear` or a restart, and the scoring stays the same for
everyone (design §5.5, §5.6).

## Requirements

### Requirement: Progress file
The dojo SHALL keep `dojo/.dojo/progress.json` (gitignored) with the prefix, sandbox path,
start time, current `{ step, screen }`, per-step records (status, attempts, hints, rescued,
stars, best-stars time, touch), achievements and the last gate result. Writes SHALL be atomic.

#### Scenario: Resume after /clear
- **WHEN** the dojo session is cleared and `/dojo` is typed again
- **THEN** the participant sees the same step and screen they left, including the last gate result

#### Scenario: Interrupted write
- **WHEN** the process dies during a write
- **THEN** the previous `progress.json` is still valid

### Requirement: Best stars kept while current
Re-gating SHALL be allowed any number of times on the current step, and the best stars SHALL be
kept. Once the participant advances, earlier steps SHALL be frozen and no gate SHALL be offered
for them.

#### Scenario: Worse retry
- **WHEN** a step at ⭐⭐⭐ is re-gated and scores ⭐
- **THEN** it stays at ⭐⭐⭐

#### Scenario: Frozen after advance
- **WHEN** the participant has moved on to the next step
- **THEN** the earlier step's stars cannot change

### Requirement: Hints never cost stars
Each hint served SHALL increase the step's hint counter and SHALL NOT change its stars.

#### Scenario: Hint then perfect gate
- **WHEN** the participant takes 3 hints then passes with ⭐⭐⭐
- **THEN** the step records 3 stars and 3 hints

### Requirement: Rescue is one fixed star
A rescued step SHALL be recorded as passed, rescued, with 1 star, and SHALL NOT be re-gated.

#### Scenario: Rescue after a pass
- **WHEN** a step already at ⭐⭐ is rescued
- **THEN** it records ⭐, rescued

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

### Requirement: Statusline
The dojo statusline SHALL show prefix, belt, step name and number, total stars and achievement
count, and SHALL add `⚠ modèle ≠ Opus` when the session model is not Opus.

#### Scenario: Model switched
- **WHEN** the session model is Sonnet
- **THEN** the statusline ends with `⚠ modèle ≠ Opus`

#### Scenario: Before setup
- **WHEN** no progress file exists
- **THEN** the statusline invites the participant to type `/dojo`
