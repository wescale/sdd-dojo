## MODIFIED Requirements

### Requirement: Gate result screen
After a gate, the result panel SHALL show each check (✓/✗ with message), the stars and any new
belt, what the judge says the next star misses as ✗ lines, the judge's good and tip lines, any
new achievement, and the next buttons: on PASS, next step and improve when below ⭐⭐⭐; on FAIL,
re-gate, hint and rescue. No screen SHALL offer a pause button. The result panel SHALL NOT show
the text of a step's `## Améliorer` section: only ⭐ Améliorer shows it.

#### Scenario: PASS at two stars
- **WHEN** the gate passes with ⭐⭐
- **THEN** the buttons offer ➡️ Étape suivante and ⭐ Améliorer

#### Scenario: PASS at one star with Améliorer texts
- **WHEN** gate 02 passes with ⭐
- **THEN** the result panel shows neither the `### ⭐⭐` nor the `### ⭐⭐⭐` text, and ⭐ Améliorer shows the `### ⭐⭐` then the `### ⭐⭐⭐` text, with ↩️ Retour back to the result

#### Scenario: PASS at two stars with Améliorer texts
- **WHEN** gate 02 passes with ⭐⭐
- **THEN** the result panel does not show the `### ⭐⭐⭐` text, and ⭐ Améliorer shows it

#### Scenario: Judge's missing points
- **WHEN** a gate passes with ⭐ and the judge lists what ⭐⭐ misses
- **THEN** each missing point is a ✗ line right under the stars, before the judge's 👍 lines

#### Scenario: Retry after a frozen plan
- **WHEN** gate 02 fails, or passes below ⭐⭐⭐
- **THEN** the result ends by saying to press 🔄 Rejouer T1, then run the skill again in a new session

#### Scenario: Retry after a frozen review base
- **WHEN** gate 03 fails, or passes below ⭐⭐⭐
- **THEN** the result ends by saying to press 🔄 Rejouer T1 (the code goes back to `dojo: implement T1`, the factory stays), then run `/<p>-review T1` in a new session

#### Scenario: No pause
- **WHEN** the participant reaches the end of the journey
- **THEN** the end panel has no button, and `/dojo` or a new session shows it again
