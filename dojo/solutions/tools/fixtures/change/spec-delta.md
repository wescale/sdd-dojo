# Spec delta

Domain: widgets

### Scenario: Search by name
- WHEN a client sends `GET /widgets?name=bolt`
- THEN the response lists the widgets whose name contains `bolt`

### Scenario: Unknown widget
- WHEN a client asks for a widget that does not exist
- AND nothing matches
- THEN the response is a 404
- THEN the body uses the usual error format

### Scenario: Missing THEN
- WHEN something happens

## Notes

WHEN outside any scenario is not counted.
