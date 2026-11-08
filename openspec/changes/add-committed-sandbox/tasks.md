# Tasks

## 1. Committed placeholder

- [x] 1.1 Add an empty `sandbox/.gitkeep` and replace `sandbox/` with `sandbox/*` and `!sandbox/.gitkeep` in the root `.gitignore`; verify `git ls-files sandbox` lists only `sandbox/.gitkeep` and `git status --porcelain` shows nothing else under `sandbox/`: `git ls-files sandbox && git status --porcelain`

## 2. Setup

- [x] 2.1 In `planSetup`, count a folder with no entry other than `.gitkeep` as a new sandbox (D1); unit tests: an empty folder and a placeholder-only folder get the new-sandbox plan (`copy` run, screen « ✨ NOUVEAU »), and the existing « sandbox kept » case is unchanged: `cd dojo && npx vitest run tools/setup.test.ts`
- [x] 2.2 Add one exclude helper writing `/.claude/settings.local.json` and `/.gitkeep` to `.git/info/exclude` idempotently, called after `git init` and by `writeGuard` (D2); unit test (network block): setup in a placeholder-only folder copies the template, makes one commit without `.gitkeep`, leaves `.gitkeep` in place and `git status` clean: `cd dojo && npx vitest run tools/setup.test.ts`
- [x] 2.3 Replace the `rm -rf` block of the setup plan screen with `npm run reset -- --yes` and « puis relance claude dans dojo/. » (D5); update `setup-flow.test.ts` (« keeps an existing sandbox » shows the reset command, no `rm -rf`): `cd dojo && npx vitest run tools/setup-flow.test.ts tools/screens.test.ts`

## 3. Rescue

- [x] 3.1 Add `.gitkeep` to rescue's `KEEP` (D3); unit test: rescuing a sandbox holding `.gitkeep` leaves it at the root, not under `.mine/`, and `git status` clean: `cd dojo && npx vitest run tools/rescue.test.ts`

## 4. Reset

- [x] 4.1 Make `reset --yes` empty the sandbox keeping (or recreating) `.gitkeep`, and empty the state folder instead of removing it, with the « vider » wording (D4); update `dojo/tools/README.md`'s reset row; tests in `panel.test.ts`: the sandbox holds only `.gitkeep`, the state folder exists and is empty after the reset itself (only the welcome panel after `main`), a second reset says « déjà à zéro », and in a temp outer repo with the new `.gitignore` the repo's `git status` is clean after the reset: `cd dojo && npx vitest run tools/panel.test.ts`
- [x] 4.2 Update the root README's « Recommencer de zéro » (the sandbox is emptied, not deleted) and check that no participant-facing text still says `rm -rf`: `grep -rn "rm -rf" README.md dojo/steps dojo/tools/screens.ts`

## 5. Integration

- [x] 5.1 Run the full checks and the strict validation: `cd dojo && npm test && npm run band:check && npm run solutions:check && cd .. && openspec validate add-committed-sandbox --strict`

## Workflow follow-up

- Commit only when the author says so; after the merge into main, tell the session working on
  `add-docker-mode` (worktree `explore-docker`) so it can rebase.
- Archive the change after review.
