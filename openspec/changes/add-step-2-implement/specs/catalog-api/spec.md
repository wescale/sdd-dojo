# Spec Delta

## ADDED Requirements

### Requirement: Coverage command
The template SHALL provide `npm run test:coverage`, which runs the whole test suite with code
coverage and prints a per-file summary, using only installed dev dependencies. The `test` script
SHALL stay `vitest run`.

#### Scenario: Coverage on a fresh copy
- **WHEN** `npm ci && npm run test:coverage` runs in a fresh copy of the template
- **THEN** every test passes, a line and branch coverage table per source file is printed, and the command exits 0
