# Proposal

## Why

Two band bugs found while testing the Docker spike; both also hit host mode (design §5.2, the
band of the 2026-10-31 decision).

1. When `git config user.name` is empty, the prefix panel has no way to confirm on screen: only
   the field and ↩️ Retour. Enter submits, but the only hint is the placeholder « ton préfixe,
   puis Entrée », which disappears at the first letter. The band passes `submitLabel="valider"`,
   but on CLI 2.1.316 the mod API draws that label only while the field has the focus ring, and a
   participant who clicks or types in the band does not always give it the ring.
2. In the Docker spike, the band's buttons did not answer the mouse until the user settings had
   `"tui": "fullscreen"`. The mod API says presses by mouse are reported "where the surface
   reports clicks (the fullscreen terminal)". The author has that setting on their host, so host
   mode was never tried without it.

## What Changes

- **A « ✅ Valider » button next to the prefix field**, on the same row. It sends what is typed
  in the field, trimmed, to the same tool as Enter (`setup-plan --prefix <value>`). Pressed with
  an empty field, it runs nothing and the band says in one line to type the prefix first.
- The button shows whenever the field shows: with the initials button (`dp (tes initiales)`)
  when a git name exists, and alone with ↩️ Retour when there is none. The placeholder stays.
- The panel carries the button's label (`input.submit`), so the band keeps no French text of its
  own beyond its existing fallback lines.
- **Mouse without fullscreen (checked, real)**: in host mode with a CLI config that lacks
  `tui`, `claude` 2.1.316 turns on focus events only (`?1004`), never mouse tracking, so the
  terminal sends no clicks. With `"tui": "fullscreen"` in the project's `.claude/settings.json`
  alone, it turns on `?1000/1002/1003/1006` and the alternate screen: the project scope is
  honoured. Fix, chosen by the author: set `"tui": "fullscreen"` in `dojo/.claude/settings.json`,
  and add one README line saying Terminal 1 opens fullscreen for the band's clicks and how to
  leave it for one launch (`CLAUDE_CODE_NO_FLICKER=0 claude`). Terminal 2 (the sandbox) keeps the
  participant's own renderer. Keyboard use (ctrl+x tab, hotkeys) is unchanged.
- Band snapshot tests cover the prefix panel without a git name.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dojo-band`: the Input field requirement gains a visible confirm button.
- `dojo-setup`: the prefix choice scenarios name the confirm button, with and without a git name.
- `dojo-band`: a new requirement that the band answers the mouse, through the dojo's own settings.

## Impact

- `dojo/tools/panel.ts` (`prefixPanel`, the `Panel.input` type), `dojo/tools/panel.test.ts`
  (a second fixture, the panel without a git name).
- `dojo/.claude/skills/dojo-band/`: `hooks/register.tsx` (the button, the typed value),
  `types/index.d.ts` (the panel type, one state key for the typed text), `hooks/band.test.tsx`,
  `hooks/fixtures.ts` (regenerated).
- `dojo/.claude/settings.json` (`tui`), `README.md` (one line under Prérequis).
- No gate, rubric or eval changes.
