# Tasks

Commands run from `dojo/` unless stated otherwise. The screen goes between the big picture and how it works, and each ticket line names its step.

## 1. Band text and parsing

- [x] 1.1 Add `### L'app et les tickets` at the end of `## Bandeau` in `steps/00-setup.md`, with the text of design D3. Leave `### Bienvenue` and the long sections untouched. Validate: `git diff steps/00-setup.md` shows one added hunk after `### Comment ça marche`
- [x] 1.2 In `tools/content.ts`, read the new subsection into `step.setup.band.appTickets` (D2). In `tools/content.test.ts`: add it to the setup fixture, report it when missing, check every setup band line ≤ 70 columns, and check that the app-and-tickets text contains none of `release`, `script`, `risque`, `currentVersion` (case-insensitive). Validate: `npx vitest run tools/content.test.ts`

## 2. Screen, panel and order

- [x] 2.1 Add `app-overview` to `Screen` (`progress.ts`) and `SetupAction` (`screens.ts`), its description, `appOverviewScreen` (➡️ Suite → `how-it-works`, ☕ Pause) and, in `bigPictureScreen`, ➡️ Suite → `app-overview` (D1). In `panel.ts`: `appOverviewPanel`, hotkey `e`, `argvOf` case. Add the `buttonOf` case to `panel.test.ts`. Validate: `npx vitest run tools/panel.test.ts`
- [x] 2.2 In `dojo.ts`, accept `screen app-overview` behind the step-0-passed guard, store it in `p.current.screen`, resume on it in `currentScreen`, and list it in the unknown-screen error. Update `setup-flow.test.ts`: the big picture's actions are `["app-overview", "pause"]`, `screen app-overview` gives `["how-it-works", "pause"]`, and `state` resumes on `app-overview`. Validate: `npx vitest run tools/setup-flow.test.ts`
- [x] 2.3 Update `tools/README.md` (the `screen …` row and the step 0 paragraph: big-picture, app-overview and how-it-works screens, `### L'app et les tickets`). Validate: `grep -n "app-overview" tools/README.md`

## 3. Gallery and snapshots

- [x] 3.1 In `gallery.ts` `setupGallery`, add the shot « l'app et les tickets » between « vue d'ensemble » and « comment ça marche ». Add a step 0 test in `panel.test.ts` on that shot: first line contains « pas indispensable de comprendre », lines for T1, T2 and T3, buttons `["➡️ Suite", "☕ Pause"]`; the 72-column and hotkey checks cover it. Validate: `npx vitest run tools/panel.test.ts`
- [x] 3.2 Refresh the snapshots and check that only expected files moved: `__snapshots__/screens-demo.txt` and `.claude/skills/dojo-band/hooks/fixtures.ts` must stay unchanged (demo content has no setup step; the fixtures hold welcome, prefix and brief). Validate: `npx vitest run -u tools && git status --short`
- [x] 3.3 Regenerate the step 1 gallery (`.dojo/screens-step-1.txt`, `.dojo/panels-step-1.txt`) with `npm run dojo -- screens --content . --step 1` and check the new panel in the panel gallery: order vue d'ensemble → l'app et les tickets → comment ça marche, every line ≤ 70 columns, hotkeys `e` and `q`. Validate: `npm run dojo -- screens --content . --step 1 && grep -n "l'app et les tickets" .dojo/panels-step-1.txt`

## 4. Integration and author acceptance

- [x] 4.1 Run the whole dojo suite and the band check. Validate: `npm test && npm run band:check`
- [x] 4.2 Author acceptance (no Opus evals): the author reads the « l'app et les tickets » panel in `.dojo/panels-step-1.txt` and in a real run (`npm run reset -- --yes`, then `claude` in `dojo/`, setup, ➡️ Suite twice), checks that nothing hints at T2's landmine. Validate: author's go recorded in the change
  - Author's go (2026-11-01, step 2 play-through): the screen « L'app et les tickets » seen in a real run, nothing hints at T2's landmine.

## Workflow follow-up

- Archive `add-step-2-implement` before archiving this change (both touch `dojo-setup`).
- Commit, then archive with `/opsx:archive add-app-overview`.
