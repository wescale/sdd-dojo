## MODIFIED Requirements

### Requirement: Améliorer texts
The step file SHALL have an `## Améliorer` section with the text for ⭐⭐ (stop on `[OPEN]` and
check scenario coverage) and the text for ⭐⭐⭐ (`notes.md` with `## Deviations` and an own
coding rule). The band SHALL show them only after a PASS, and only on the ⭐ Améliorer screen.

#### Scenario: First PASS
- **WHEN** gate 02 passes with ⭐
- **THEN** the result panel shows no Améliorer text, and ⭐ Améliorer shows the ⭐⭐ text then the ⭐⭐⭐ text
