# Spec Delta

## ADDED Requirements

### Requirement: Intro panels after the setup
After gate 00 passes, the band SHALL show three intro panels in order, each with ➡️ Suite:
« Pourquoi le SDD » (intent kept in files, not in the chat), « Tes skills » (a skill captures
the participant's way of working, and the parts of a factory), « skill-creator » (what it does,
and that the participant's job is to know what they want and judge the result). The last one
leads to the big-picture panel.

#### Scenario: Setup passed
- **WHEN** the participant presses ➡️ Suite on the passed setup result
- **THEN** the band shows « Pourquoi le SDD », then « Tes skills », then « skill-creator », then the big-picture panel, one ➡️ Suite at a time

#### Scenario: No live talk assumed
- **WHEN** a participant plays alone, with no facilitator and no deck
- **THEN** the intro panels state the ideas the participant needs to start step 1, with no reference to a talk, a deck or a facilitator

### Requirement: Intro can be skipped
The first intro panel SHALL also offer ⏭ Passer l'intro, which goes straight to the big-picture
panel. Skipping SHALL change nothing else in the journey: no stars, no achievement, no record
that the intro was skipped. The same panels SHALL serve a participant alone and one in a room:
there is no solo mode.

#### Scenario: Seen in the room
- **WHEN** the participant presses ⏭ Passer l'intro on « Pourquoi le SDD »
- **THEN** the band shows the big-picture panel, and the journey is the same as after reading the three panels

#### Scenario: Skip only on the first panel
- **WHEN** the participant is on « Tes skills » or « skill-creator »
- **THEN** the only button is ➡️ Suite

### Requirement: Intro panels text
The intro panels' text SHALL come from the setup step file, one subsection of `## Bandeau` per
panel, every line at most 70 columns, in French. They SHALL NOT name a step's contract, a gate
check, `scripts/release-notes.ts` or a risk of any ticket.

#### Scenario: Missing intro text
- **WHEN** `steps/00-setup.md` has no `### Tes skills` under `## Bandeau`
- **THEN** the tool's format check names the file and the missing subsection

#### Scenario: Line width
- **WHEN** the band shows any intro panel
- **THEN** no line of its text is wider than 70 columns

### Requirement: Resume on an intro panel
The progress file SHALL record the intro panel the participant is on, like the other step 0
screens. A new dojo session, or `/dojo`, SHALL show that panel again with its buttons. The intro
panels SHALL only be reachable once gate 00 has passed.

#### Scenario: Restart on « Tes skills »
- **WHEN** the participant is on « Tes skills » and restarts claude in `dojo/`
- **THEN** the band shows « Tes skills » again, with ➡️ Suite

#### Scenario: Before the setup
- **WHEN** an intro panel is asked for while gate 00 has not passed
- **THEN** the tool refuses with the same message as for the big-picture panel, and the progress file is unchanged

## MODIFIED Requirements

### Requirement: Welcome when no journey exists
When a dojo session starts and no progress file exists, the band SHALL show a welcome panel in
French (what the participant builds, the Opus requirement) with a button that starts the setup.
The banner and the long welcome text are not shown in the band; the intro panels after the setup
carry what a participant needs without a live talk.

#### Scenario: Fresh clone
- **WHEN** a participant starts `claude` in `dojo/` for the first time
- **THEN** the band shows the welcome panel with 🚀 On commence, and no file is created

### Requirement: Big picture before step 1
After the intro panels (or their skip), the band SHALL show the big-picture panel (pipeline, two
terminals, the per-step loop, in short), then the app-and-tickets panel, then the how-it-works
panel, each with a button to continue, and then the step 1 brief. In Docker mode, the
two-terminals part SHALL say that each terminal is a shell opened in the container with the
README's command.

#### Scenario: Setup passed
- **WHEN** gate 00 passes
- **THEN** the participant sees the setup checks, then the intro panels, then the big picture, then the app and the tickets, then how it works, then the step 1 brief, all in the band

#### Scenario: Restart on the app-and-tickets panel
- **WHEN** the participant is on the app-and-tickets panel and restarts claude in `dojo/`
- **THEN** the band shows the app-and-tickets panel again, with ➡️ Suite

#### Scenario: Big picture in Docker mode
- **WHEN** gate 00 passes in Docker mode
- **THEN** the big-picture panel gives the command that opens a shell in the container, then `cd dojo && claude` and `cd sandbox && claude` as in host mode

#### Scenario: Big picture unchanged
- **WHEN** the participant reaches the big-picture panel, through the intro or its skip
- **THEN** the big-picture, app-and-tickets and how-it-works panels read exactly as before this change

### Requirement: Root README
The repository root SHALL have a short French README describing two modes at the same level, the
participant choosing one. Host mode: prerequisites (Node ≥ 20, git, a Claude plan that gives
Claude Code with Opus, a CLI version that supports mods, skill-creator, a terminal, not the
desktop app) and how to start (`cd dojo && npm ci && claude`). Docker mode: prerequisites and how
to start, with no experimental or at-your-own-risk wording. The root SHALL hold nothing
Claude-related.

#### Scenario: First read
- **WHEN** a participant opens the cloned repo
- **THEN** the README tells them the three commands and the minimum Claude Code version, and nothing else is needed to reach the welcome panel

#### Scenario: Docker mode chosen
- **WHEN** a participant reads the README's Docker section
- **THEN** it gives its prerequisites (Docker, a Claude plan that gives Claude Code with Opus, a terminal, with no uid condition), says that only `sandbox/` is shared and why seccomp and system paths are relaxed, gives the commands to start the container and to open a shell in it for terminals 1 and 2, says that the band's commands then work as written, and gives the fresh-start command

#### Scenario: No correspondence table
- **WHEN** a participant reads the README's Docker section
- **THEN** it holds no table translating the band's commands into Docker commands

#### Scenario: Plans named
- **WHEN** a participant reads the prerequisites of either mode
- **THEN** they name the plans checked to give Claude Code with Opus (Teams, and Pro or Max when checked), and say once that about 1h30 in two terminals, with subagents at each gate, can use up a small plan's quota

#### Scenario: Stuck alone
- **WHEN** a participant playing with no facilitator is stuck
- **THEN** the README's « Bloqué ? » section covers a missing band, a failed setup, a reached quota and starting over, each with what to do, and names no facilitator-only command
