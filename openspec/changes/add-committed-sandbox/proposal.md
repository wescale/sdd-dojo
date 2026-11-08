# Proposal

## Why

In the opening talk the facilitator says « open two terminals, one in `dojo/`, one in `sandbox/` »,
but `sandbox/` only exists once the setup has run, so terminal 2 cannot be opened first. Committing
the folder with a placeholder makes it exist from the clone, and gives the experimental Docker mode
a mount point that already exists (`./sandbox` mounted directly).

## What Changes

- The repo commits `sandbox/.gitkeep`; the root `.gitignore` ignores `sandbox/*` except
  `!sandbox/.gitkeep`.
- The setup treats a sandbox that is empty, or holds only `.gitkeep`, as a new sandbox: template
  copy, `npm ci`, git repo with one commit, guard. A sandbox with any other content is kept, as
  today.
- The placeholder is never the participant's work: the setup lists it in the sandbox's
  `.git/info/exclude` (it is not in the initial commit, and the gates' `clean` checks ignore it),
  and rescue never sets it aside in `.mine/`.
- `npm run reset -- --yes` empties the sandbox and keeps `.gitkeep` instead of deleting the folder,
  and empties `dojo/.dojo/` instead of deleting it (a mount point keeps working). After a reset the
  repo's `git status` is clean.
- The setup plan's fresh-start command for an existing sandbox becomes `npm run reset -- --yes`
  (was `rm -rf <sandbox>`); the README's « Recommencer de zéro » section says the sandbox is
  emptied, not deleted.
- Terminal 2 opened before setup: tested in a real terminal, the guard (Bash sandbox, Read deny on
  `dojo/`) is picked up live by a session started in the empty `sandbox/`, but the pinned model is
  not. Decision: no change to the end-of-setup screen; the existing « garde Opus dans tes deux
  terminaux » warning covers the model.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dojo-setup`: « Setup operation » also covers an empty or placeholder-only sandbox and keeps the
  placeholder out of the participant's git; « Existing sandbox kept » shows
  `npm run reset -- --yes` instead of `rm -rf`; « Start over » empties the sandbox and `.dojo/`
  instead of deleting them; a new requirement commits the `sandbox/` placeholder in the repo.
- `dojo-rescue`: « Snapshot applied and committed » also keeps `.gitkeep`.

## Impact

- Repo: `.gitignore`, new `sandbox/.gitkeep`, `README.md`.
- Code: `dojo/tools/setup.ts` (`planSetup`, `writeGuard` exclude list), `dojo/tools/rescue.ts`
  (`KEEP`), `dojo/tools/dojo.ts` (`reset`), `dojo/tools/screens.ts` (setup plan screen),
  `dojo/tools/README.md` (reset row).
- Tests: `setup.test.ts`, `setup-flow.test.ts`, `rescue.test.ts`, `panel.test.ts`.
- Gate 00 (`template` check by file presence) and the `clean` checks (git status) need no code
  change; tests confirm it.
- The Docker work (`add-docker-mode`, `explore-docker` worktree) rebases on this once merged.
