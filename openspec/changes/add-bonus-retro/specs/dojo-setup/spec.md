# Spec Delta

## MODIFIED Requirements

### Requirement: App and tickets panel
The app-and-tickets panel SHALL open with a line saying the app need not be understood in
detail and the panel can be skipped, then describe the Catalog app in at most two lines, then
give one line per ticket T1 and T2 with its subject and the step that uses it. Its only
button SHALL be ➡️ Suite. Its text SHALL come from the setup step file, every line
at most 70 columns.

#### Scenario: Panel content
- **WHEN** the participant presses ➡️ Suite on the big-picture panel
- **THEN** the band shows the skip line first, the Catalog lines, then one line each for T1 and T2, with no T3 line and no « boss », and the button ➡️ Suite

#### Scenario: Skipped at once
- **WHEN** the participant presses ➡️ Suite on the app-and-tickets panel without reading it
- **THEN** the band shows the how-it-works panel, and nothing else changes in the journey

#### Scenario: Missing band text
- **WHEN** `steps/00-setup.md` has no `### L'app et les tickets` under `## Bandeau`
- **THEN** the tool's format check names the file and the missing subsection
