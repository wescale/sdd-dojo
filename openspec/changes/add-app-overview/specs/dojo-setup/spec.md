# Spec Delta

## MODIFIED Requirements

### Requirement: Big picture before step 1
After gate 00 passes, the band SHALL show the big-picture panel (pipeline, two terminals, the
per-step loop, in short), then the app-and-tickets panel, then the how-it-works panel, each with
a button to continue, and then the step 1 brief. The full versions are presented live by the
facilitator.

#### Scenario: Setup passed
- **WHEN** gate 00 passes
- **THEN** the participant sees the setup checks, then the big picture, then the app and the tickets, then how it works, then the step 1 brief, all in the band

#### Scenario: Restart on the app-and-tickets panel
- **WHEN** the participant is on the app-and-tickets panel and restarts claude in `dojo/`
- **THEN** the band shows the app-and-tickets panel again, with ➡️ Suite and ☕ Pause

## ADDED Requirements

### Requirement: App and tickets panel
The app-and-tickets panel SHALL open with a line saying the app need not be understood in
detail and the panel can be skipped, then describe the Catalog app in at most two lines, then
give one line per ticket T1, T2 and T3 with its subject and the step that uses it. Its only
buttons SHALL be ➡️ Suite and ☕ Pause. Its text SHALL come from the setup step file, every line
at most 70 columns.

#### Scenario: Panel content
- **WHEN** the participant presses ➡️ Suite on the big-picture panel
- **THEN** the band shows the skip line first, the Catalog lines, then one line each for T1, T2 and T3, with the buttons ➡️ Suite and ☕ Pause

#### Scenario: Skipped at once
- **WHEN** the participant presses ➡️ Suite on the app-and-tickets panel without reading it
- **THEN** the band shows the how-it-works panel, and nothing else changes in the journey

#### Scenario: Missing band text
- **WHEN** `steps/00-setup.md` has no `### L'app et les tickets` under `## Bandeau`
- **THEN** the tool's format check names the file and the missing subsection

### Requirement: No planted trap revealed before its step
The app-and-tickets panel SHALL NOT name `scripts/release-notes.ts`, the release notes, any
consumer of `GET /services`, or a risk or difficulty of any ticket. Ticket lines SHALL give only
the ticket's subject, so that step 5 can still reveal T2's missed consumer (design §6, §7).

#### Scenario: T2 line
- **WHEN** the participant reads T2's line on the app-and-tickets panel
- **THEN** it gives the subject of the ticket (the format of `GET /services`) and contains neither `release`, `script` nor `risque`
