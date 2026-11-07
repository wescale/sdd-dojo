# Tasks

## 1. Panel

- [x] 1.1 Add `submit?: string` to `Panel.input` in `dojo/tools/panel.ts` and to the band's copy in `dojo/.claude/skills/dojo-band/types/index.d.ts`; `prefixPanel` sets it to « ✅ Valider », with and without a suggested prefix. Verify: `cd dojo && npx vitest run tools/panel.test.ts`
- [x] 1.2 In `panel.test.ts`, assert both prefix panels carry `input.submit`, the no-name one has no initials button, and export a `PREFIX_NO_NAME` fixture from the gallery shot « préfixe (sans nom git) »; regenerate `fixtures.ts` with `npx vitest run tools/panel.test.ts -u`. Verify: `cd dojo && npm test`

## 2. Band

- [x] 2.1 Add the `typed` atom (contract in `types/index.d.ts`), `onInput` writing it, `value` reading it, and a `✅ Valider` Button on the field's row that runs `[...input.tool, typed.trim()]` or, empty, sets the local note « ✗ Tape d'abord ton préfixe dans le champ. »; clear `typed` on submit and when the view changes. Verify: `cd dojo && npm run band:check`
- [x] 2.2 Band tests in `hooks/band.test.tsx`: the no-name prefix panel draws the field, « ✅ Valider » and « ↩️ Retour » and no initials button; typing (`kind: 'change'`) then pressing « ✅ Valider » runs `setup-plan --prefix <value>`; pressing it empty runs nothing and shows the note; the named panel still draws its initials button and « ✅ Valider ». Verify: `cd dojo && npm run band:check`

## 3. Mouse

- [x] 3.1 Add `"tui": "fullscreen"` to `dojo/.claude/settings.json`. Verify: a pty launch with a `CLAUDE_CONFIG_DIR` lacking `tui` turns on mouse tracking (`?1000h`/`?1006h`) and the alternate screen
- [x] 3.2 Add one French line to `README.md` under « Démarrer »: Terminal 1 opens in plein écran so the band's buttons take the mouse, and `CLAUDE_CODE_NO_FLICKER=0 claude` to start it without (then ctrl+x tab and the letters). Verify: read the README

## 4. Check

- [x] 4.1 Full run. Verify: `cd dojo && npm test && npm run band:check`
- [ ] 4.2 Author check in a real terminal: with `git config user.name` empty (e.g. `GIT_CONFIG_GLOBAL=/dev/null`), the prefix panel shows the field, « ✅ Valider » and « ↩️ Retour »; a typed prefix confirmed by a click on « ✅ Valider » reaches the setup plan; with a name, the initials button is still there. Verify: the author's go
  - Left open at archive (2026-11-07, author's call): merged without the real-terminal check.

## Workflow follow-up

- No commit until the author says so; then archive the change.
