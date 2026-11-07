# facilitator-kit Specification

## Purpose
What the facilitator runs the workshop with: the intro deck, made with Claude slides, and one
page of notes. No dry-run checklist.

## Requirements

### Requirement: Intro deck on Claude slides
The intro SHALL be a Claude slides deck (the claude.ai Slides Artifact type), in French, holding
in order: a cover, what SDD is, the factory the participants build drawn as a diagram with
icons, a quote slide (« Skills are how I like to work. Not teaching the agent anything new. »),
the anatomy of a factory, skill-creator in short, how the workshop works, and a screenshot of the
two terminals. The slides SHALL address the room as « vous »; the cover keeps the CFP title. There
SHALL be no Excalidraw deck, no Unknowns slide and no slide revealing that the dojo is itself a
factory.

#### Scenario: Deck order
- **WHEN** the facilitator pages through the deck
- **THEN** they see cover, SDD, factory diagram, quote, anatomy, skill-creator, how it works and the terminals screenshot, eight slides in all

#### Scenario: Factory diagram
- **WHEN** the factory slide is shown
- **THEN** it draws ticket → plan → implement → review loop → archive, each step with an icon and the files it leaves on disk, and shows continuous improvement and the retro outside that sequence, not as a fifth step

#### Scenario: Quote
- **WHEN** the quote slide is shown
- **THEN** the quote fills the slide in English, with its source « Pocock vs Pstack vs Osmani » under it and the video's link in the notes

#### Scenario: Anatomy
- **WHEN** the anatomy slide is shown
- **THEN** it shows six building blocks (skill, subagent, references, state file, guardrails, governance) chained by a workflow that encodes the team's way of working

#### Scenario: How the workshop works
- **WHEN** the « how the workshop works » slide is shown
- **THEN** it shows the repository to clone, the two terminals (`cd dojo && claude`, `cd sandbox && claude`), each step of the loop under the terminal where it happens, and that both terminals stay on Opus, without asking participants to type a dojo command

#### Scenario: Terminals screenshot
- **WHEN** the last slide is shown
- **THEN** it shows the author's screenshot of the dojo terminal with its band next to the work terminal

### Requirement: WeScale charter
Every slide SHALL follow the WeScale 2026 charter: Open Sans, the charter's colors (navy text,
violet kickers and accents), the template's background image on the dark slides (cover, quote,
last slide), and the pagination « NN / TT ». Content slides SHALL have a kicker above the title.

#### Scenario: Charter on a content slide
- **WHEN** the skill-creator slide is shown
- **THEN** it has a violet kicker, a navy Open Sans bold title, at most one magenta emphasis, and « 06 / 08 » at the bottom right

#### Scenario: Dark slides
- **WHEN** the cover, the quote or the last slide is shown
- **THEN** the WeScale template's background image fills it behind the content

### Requirement: Speaker notes
Every slide SHALL carry speaker notes in French: what to say in about one minute, and for the
setup-related slides (cover, how it works), the long texts that the band leaves to the facilitator (banner, welcome,
big picture, how it works). The notes SHALL hold nothing a participant must not see, since anyone
who opens the deck can read them.

#### Scenario: Notes on every slide
- **WHEN** the facilitator presents any slide
- **THEN** its notes give what to say, in French, and none quotes a reference solution, a rubric example or a hint text

### Requirement: Deck source in the repository
The deck's content SHALL be kept as plain files under `dojo/facilitator/slides/` (the deck index,
one HTML file per slide, and the images it uploads), so the deck can be published again from
them. The repository root SHALL stay free of anything Claude-related.

#### Scenario: Republish from the repo
- **WHEN** the author publishes the deck from `dojo/facilitator/slides/` to its existing link
- **THEN** the deck shows the slides of those files, in the index's order

#### Scenario: Root stays clean
- **WHEN** the repository root is listed after this change
- **THEN** it has no `.claude/`, no `CLAUDE.md` and no deck file

### Requirement: Minimal facilitator notes
`dojo/facilitator/notes.md` SHALL be one page in French with five short parts: the 2-hour agenda
(intro, hands-on, wrap-up), the deck's link, what to check before the session (repository access,
seat type and usage limits on the Teams plan, Claude Code version with the band, skill-creator
installed, Opus), what to watch during the hands-on (steps 2 and 3 are the likely rescue points,
🛟 keeps everyone moving), and the wrap-up points.

#### Scenario: Notes stay short
- **WHEN** the facilitator opens `dojo/facilitator/notes.md`
- **THEN** it holds the five parts, about one printed page, and no dry-run checklist

#### Scenario: Deck link
- **WHEN** the facilitator needs the slides
- **THEN** `notes.md` gives the deck's claude.ai link

#### Scenario: No design doc pointer
- **WHEN** the facilitator reads `notes.md`
- **THEN** it does not send them to a design document outside the repository's README and specs
