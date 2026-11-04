## ADDED Requirements

### Requirement: Lines wrapped to the terminal
The dojo tool SHALL write each panel line unwrapped, one paragraph or item per line, and the band
SHALL wrap it to the terminal's width at render time, its next lines under the first word (a
check mark, a bullet or a number). A step's `## Améliorer` texts SHALL keep each paragraph and
each item on one line. The text gallery (`screens`) SHALL wrap lines as an 80-column terminal
would.

#### Scenario: Narrow terminal
- **WHEN** a judge line « ✗ Ton skill fait la revue lui-même dans son propre contexte au lieu de la confier à un subagent indépendant. » is shown in a band 50 columns wide
- **THEN** it wraps into three lines, the second and third under the text after « ✗ », with no line broken twice
