# Design

## Context

See proposal.md for the two bugs. Facts this design rests on, from the mod API of CLI 2.1.316
(the `plugin-authoring` types) and from launches recorded in a pty:

- `Input` has `onSubmit` (Enter), `onInput` (every change, the whole text), `value` (the text
  drawn; the person's typing replaces it until the hook draws another), `placeholder`, and
  `submitLabel`, "drawn beside the field while it has focus". There is no `onChange`. A Button
  cannot read a field directly; the field's text reaches the mod only through `onInput` or
  `onSubmit`.
- The panel is data from `dojo/tools/panel.ts`; the band draws it and holds no dojo logic
  (design D1, D5). The band's state is `$.state` atoms declared in `types/index.d.ts`.
- Mouse: classic renderer → only `?1004` (focus events); fullscreen → `?1000/1002/1003/1006`
  and `?1049`. A project `.claude/settings.json` with `"tui": "fullscreen"` alone switched a
  launch whose user settings lacked `tui` to fullscreen.

## Goals / Non-Goals

**Goals:** a visible confirm on the prefix panel, with or without a git name; band clicks that
work for every participant in Terminal 1.

**Non-Goals:** other inputs (there are none today); a hotkey for « ✅ Valider »; changing
Terminal 2's renderer; Docker-mode specifics (the spike gets the fix through the same settings).

## Decisions

1. **The typed text is band state, fed by `onInput`.** A new atom `typed: string | null` holds
   the field's text. `onInput` writes it; the Button reads it on press. The Input is drawn with
   `value={typed ?? ''}` so a redraw (the atom write, a busy line, a refresh) never drops what was
   typed. *Alternative*: a module variable, which avoids a redraw per keystroke, but is lost on a
   mod reload and is not visible to `claude plugin test`. *Alternative*: drop the button and add a
   flow line « puis Entrée »: the brief's fallback, kept for an API without `onInput`, not needed
   here.
2. **`typed` is cleared when the panel changes** (the band stores a new view whose title or
   `input` differs), and after a submit that runs a tool. A refused prefix comes back as the same
   prefix panel with a `note`, and the field is cleared then too, like after Enter today.
3. **The label comes from the panel**: `input.submit = « ✅ Valider »` in `prefixPanel`, so the
   French text stays in `panel.ts`; the band draws the button only when `input.submit` is set.
   No hotkey: a letter typed in the field must stay a letter, and Enter already submits.
4. **Layout**: one row, `› ` + field + `[ ✅ Valider ]` (about 14 columns), the field taking the
   rest; inside 72 columns at the 80-column minimum. `submitLabel="valider"` stays (it adds the
   hint when the field has focus). The placeholder stays.
5. **Empty press**: the band writes its local `note` atom, « ✗ Tape d'abord ton préfixe dans le
   champ. », the same channel as its other local lines, and runs nothing.
6. **Mouse**: `"tui": "fullscreen"` in `dojo/.claude/settings.json`, plus a README line under
   Démarrer. The project scope wins over the user scope, so even a participant who chose
   `"default"` gets fullscreen in `dojo/`; the README line gives `CLAUDE_CODE_NO_FLICKER=0
   claude` to opt out for one launch (keyboard then: ctrl+x tab and the hotkeys).

## Risks / Trade-offs

- [A redraw per keystroke in the field] → the band is small; the busy line already redraws it
  the same way. If it flickers in the real terminal, fall back to the module variable (decision 1).
- [`value` and typing fight, e.g. the cursor jumps] → caught in the author's real-terminal check;
  then drop `value` and keep `onInput` only.
- [Fullscreen changes T1's feel: Claude's own scrollback and selection, not the terminal's] →
  the 📋 Prompt view says « sélectionne-le à la souris »; fullscreen selection copies too, and
  📋 Copier le prompt does not depend on it. The README line says how to opt out.
- [`/tui` is a research preview] → pinned to the CLI version the README requires; re-check on
  upgrade.

## Migration Plan

None: the panel type gains an optional field, the band state a new key with a `null` default.
