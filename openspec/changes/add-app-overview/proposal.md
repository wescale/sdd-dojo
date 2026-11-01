# Proposal

## Why

After setup, the participant goes from gate 00 straight to the factory (big picture, how it
works) and then into step 1 on T1, without having been told what the Catalog app is or what the
three backlog tickets ask. The setup plan only shows `backlog/T1.md T2.md T3.md` as file names.
Design §6 describes the app and its tickets, and §5.2 lists step 0's screens. This change adds
one short, skippable band screen that names the app and the three tickets, so step 1 does not
open on an unknown ticket. It must reveal nothing of T2's planted landmine, which step 5 reveals
(§6 Tickets, §7).

## What Changes

- **New step 0 screen « L'app et les tickets »** (screen and action `app-overview`), shown after
  gate 00 passes, between the big picture and how it works. It holds, in this
  order:
  - a first line saying the participant does not need to know the app in detail and can skip
    the screen;
  - one or two lines on Catalog (a small Express/TypeScript API: service catalog and deploy
    registry, in-memory data, vitest tests);
  - one line per ticket, T1, T2 and T3, with the step that uses it, worded so
    that nothing hints at T2's consumer (`scripts/release-notes.ts`) or at any risk;
  - the buttons ➡️ Suite and ☕ Pause.
- **New band text** in `dojo/steps/00-setup.md`: a `### L'app et les tickets` subsection of
  `## Bandeau`, every line at most 70 columns. No new long `##` section: the band text is the
  only version (design D2). The `### Bienvenue` subsection is not touched.
- **The step 0 order changes**: gate 00 PASS → ➡️ Suite → vue d'ensemble → **l'app et les
  tickets** → comment ça marche → step 1. The screen is recorded in the
  progress file, so a restart resumes on it like the other setup screens.
- **Tooling follows**: the parser requires the new subsection, the panel gallery
  (`.dojo/panels-step-1.txt`) and the band's snapshots show the new screen, and the tests that
  list step 0's screen order are updated.
- No evals: the screen has no gate and no judge. The author validates it by reading the panel in
  the gallery and in a real run.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dojo-setup`: the « Big picture before step 1 » requirement gains the app-and-tickets panel in
  the post-setup sequence, and a new requirement fixes that panel's content, including that it
  reveals no planted trap.

## Impact

- `dojo/steps/00-setup.md` (`## Bandeau` only).
- `dojo/tools/content.ts` (parse the new band subsection), `screens.ts` (`appOverviewScreen`,
  the big picture's Suite target), `panel.ts` (`appOverviewPanel`, hotkey, `argvOf`),
  `progress.ts` (`Screen`), `dojo.ts` (`screen app-overview`, resume), `gallery.ts`, and their
  tests (`content`, `panel`, `screens`, `setup-flow`).
- `dojo/tools/README.md` (step 0's screens).
- `dojo/.dojo/panels-step-1.txt` and `screens-step-1.txt` (generated gallery, not tracked).
- No change to the sandbox template, the tickets, the gates or the rubrics.
- Coordination: the parallel change `add-session-evidence` adds a line to `### Bienvenue` in the
  same file; `add-step-2-implement` (not archived yet) adds a requirement to `dojo-setup`. Neither
  touches the requirement modified here.

