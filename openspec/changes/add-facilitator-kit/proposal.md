# Proposal

## Why

The dojo is built through the bonus (`add-bonus-retro`, archived 2026-11-07). The facilitator still
has nothing to run the session itself with: the 10-minute intro of design §3 has no slides, and
the setup step's long texts (banner, welcome, big picture, how it works) are "presented live by
the facilitator" (spec dojo-setup) with no support to present them. Design §11 planned an
Excalidraw deck, notes on timing and a dry-run checklist. The author decided on 2026-11-07 to make
the deck a Claude slides deck, to keep the notes minimal, and to drop the dry-run.

## What Changes

- **Intro deck** made with Claude slides (the claude.ai Slides Artifact type) instead of
  `facilitator/slides.excalidraw`, in French and in the WeScale 2026 charter: a cover, what SDD
  is, the factory the participants build (a diagram with icons), a quote slide (« Skills are how
  I like to work »), the anatomy of a factory, skill-creator in short, how the workshop works, and
  a screenshot of the two terminals: eight slides, reviewed on claude.ai on 2026-11-07. Speaker
  notes on each slide. Its source files (`deck.json` and one HTML file per slide) live in
  `dojo/facilitator/slides/`; the published deck is private to the author, who shares it.
- **Facilitator notes, minimal**: `dojo/facilitator/notes.md`, one page in French: the
  agenda, the deck link, what to check before the session, what to watch during the hands-on,
  and the wrap-up points.
- **No dry-run** (author, 2026-11-07): the dry-run checklist of §11 and the « final full run »
  of §14 (one uninterrupted run from setup to the end screen, « part of the §11 dry-run ») are
  dropped from the plan. Gates, evals and the per-step play-throughs stay the only checks.
- **Design doc**: §2 (intro on Claude slides), §4 (`facilitator/` contents), §9 (no dry-run),
  §11, §13 (mitigations that relied on the dry-run) and §14 (no final full run) updated.

Out of scope: the wrap-up demo itself (the real `perso-*` factory, shown live), the live
leaderboard (§12), any change to the dojo tool, steps, gates or the band.

## Capabilities

### New Capabilities

- `facilitator-kit`: what the facilitator runs the session with: the intro deck (content,
  language, where its source lives, how it is published) and the minimal notes.

### Modified Capabilities

None: no participant-facing behavior changes. The dojo-setup spec already leaves the long setup
texts to the facilitator; the deck is where they are presented.

## Impact

- New: `dojo/facilitator/slides/project/deck.json`, `dojo/facilitator/slides/project/slides/*.html`,
  `dojo/facilitator/notes.md`; one private claude.ai Slides deck (its URL in `notes.md`).
- Changed: `docs/superpowers/specs/2026-10-04-sdd-dojo-design.md` (§2, §4, §9, §11, §13, §14).
- Nothing Claude-related at the repo root: the deck source is plain HTML and JSON under
  `dojo/facilitator/`.
- No tests, evals or state rebuild: nothing the dojo runs changes.
