## MODIFIED Requirements

### Requirement: Améliorer texts
The step file SHALL have an `## Améliorer` section. The ⭐⭐ text SHALL ask for an independent
reviewer (a subagent given only the change folder's path, judging without fixing) and say why:
a review often runs in the very session that implemented the code, whose author is badly placed
to review it. The ⭐⭐⭐ text SHALL ask for a traceable, bounded loop, and nothing of the
participant's own. The band SHALL show them only after a PASS, and only on the ⭐ Améliorer
screen.

#### Scenario: First PASS
- **WHEN** gate 03 passes with ⭐
- **THEN** the result panel shows no Améliorer text, and ⭐ Améliorer shows the ⭐⭐ text with its why, then the ⭐⭐⭐ text
