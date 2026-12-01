# Proposal

## Why

The repo is about to go public (WeScale GitHub), and people will play the dojo alone, with no
facilitator to present the 10-minute intro deck. Today the band leaves the ideas behind the
workshop (why SDD, a skill captures *your* way of working, the parts of a factory, what
skill-creator does) to that live talk, and the README only accepts a Claude Teams subscription.

## What Changes

- Step 0 gets three short intro panels in the band, shown after gate 00 passes and before the
  big picture: « Pourquoi le SDD », « Tes skills » (the « Skills are how I like to work » thesis
  and the anatomy of a factory), « skill-creator ». They carry the deck's key ideas in at most
  70 columns per line, band text only, from new `### ` subsections of `## Bandeau` in
  `steps/00-setup.md`.
- The first intro panel offers ⏭ Passer l'intro, which goes straight to the big picture, so a
  participant who just saw the deck in a room loses one button press. The same texts serve
  both: no solo mode, no flag.
- The setup result's ➡️ Suite now leads to the first intro panel. The rest of the chain (big
  picture → app and tickets → how it works → step 1) is unchanged.
- The intro panels are resumable like the other step 0 screens.
- Prerequisites accept Teams, Pro or Max (any plan that gives Claude Code with Opus), in the
  README's two modes, with one line warning that about 1h30 of Opus in two terminals, with
  subagents at each gate, can use up a Pro plan's quota. This is conditional on a check, at the
  start of the tasks, that Pro gives Opus in Claude Code; if it does not, Pro is left out.
- The README gets a short « Bloqué ? » section for someone playing alone (no band, failed
  gate 00, quota reached, start over), since no facilitator is there to help.
- The specs stop saying that the long welcome and big-picture texts are « presented live by the
  facilitator ».
- Out of scope: the clone URL (stays GitLab until the GitHub repo exists), the intro deck
  (unchanged) and the facilitator notes (live wording kept; one line says the intro panels can
  be skipped), opening `/dojo check` and
  `/dojo doctor` to participants, any change to steps 1 to 6, gates, rubrics or stars.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dojo-setup`: new intro panels between the setup result and the big picture, with a skip;
  welcome and big-picture requirements no longer rely on a live presentation; README
  prerequisites accept Teams, Pro or Max and the README has a « Bloqué ? » section.
- `dojo-docker`: Docker mode's prerequisites accept the same plans as host mode.

## Impact

- `dojo/steps/00-setup.md` (three new band subsections), `dojo/tools/content.ts` (parse and
  format-check them), `progress.ts` (`Screen`), `screens.ts` (three screens, `SetupAction`,
  descriptions, resume, setup result's next action), `panel.ts` (hotkeys, argv, panels),
  `dojo.ts` (`screen` command), `gallery.ts` and the setup-flow, panel, screens and content
  tests.
- `README.md` (plans in both modes, « Bloqué ? »), `openspec/config.yaml` (audience line),
  `dojo/facilitator/notes.md` (one line), step 0's `minutes`.
- Host and Docker modes alike; panels after the big picture are byte-identical to today.
