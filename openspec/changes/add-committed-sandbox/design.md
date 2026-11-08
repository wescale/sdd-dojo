# Design

## Context

See proposal.md for the motivation. Current state:

- `planSetup` (`dojo/tools/setup.ts`) sets `exists = existsSync(sandbox)`; `exists` both skips the
  copy and switches the plan screen to « déjà là : je le garde tel quel » with an `rm -rf` line.
- Step order: copy, deps (`npm ci`), git (`git init`, `git add -A`, commit), guard. The guard step
  writes `.claude/settings.local.json` and adds it to `.git/info/exclude`, *after* the commit.
- Rescue (`dojo/tools/rescue.ts`) diffs `walk(sandbox, KEEP)` against the state snapshot: any file
  not in the snapshot is set aside in `.mine/` and removed.
- `reset` (`dojo/tools/dojo.ts`) `rmSync`s the sandbox (only when it holds `backlog/T1.md` and is
  outside `dojo/`) and the state folder.
- Gate 00's `template` check tests the presence of four template paths; the `clean` checks of gates
  02–04 read `git status --porcelain`; checkpoint's `git clean -fd` keeps excluded files.

Tested (scratch clone, real pty): with the repo's `.gitignore` set to `sandbox/*` +
`!sandbox/.gitkeep`, a nested sandbox repo on top of the tracked placeholder leaves the outer
`git status` clean.

## Goals / Non-Goals

**Goals:**
- A placeholder-only or empty `sandbox/` gets the same setup as a missing one.
- The placeholder never shows up as participant work: not committed in the sandbox, not dirty, not
  set aside by rescue, not removed by reset.

**Non-Goals:**
- Docker mode itself (worked on in the `explore-docker` worktree).
- Migrating a sandbox created before this change (see Risks).
- Any change to the end-of-setup screen for a terminal 2 opened before setup (tested: the guard
  holds live; the author chose to keep the existing Opus warning only).

## Decisions

### D1. « New sandbox » means no entry other than `.gitkeep`

`planSetup` computes `exists` as « the folder exists and holds an entry other than `.gitkeep` ».
Everything downstream (copy step, plan screen, setup result) already keys on `exists`, so the
empty and placeholder-only cases get the new-sandbox plan without other changes. `cpSync` copies
into an existing folder. A `.DS_Store` or any other file keeps the sandbox « kept »: the rule
stays the one the author stated, and the reset command is one line away.

### D2. The placeholder is excluded before the initial commit

One helper writes the sandbox's `.git/info/exclude` lines idempotently: `/.claude/settings.local.json`
(the guard file, as today) and `/.gitkeep`. The git step calls it right after `git init`, before
`git add -A`, so `.gitkeep` is never in the initial commit; the guard step keeps calling it, which
also covers a kept sandbox that already has `.git`. The shown commands stay `git init && git add -A
&& git commit …`: like the guard, the exclude is the dojo's business. Because the exclude makes
`.gitkeep` an ignored file, the gates' `clean` checks and checkpoint's `git clean -fd` (no `-x`)
already leave it alone: no gate code changes.

Alternative: delete `.gitkeep` during setup. Rejected: it is tracked by the outer repo, so its
deletion would make the repo's `git status` dirty for the whole workshop.

### D3. Rescue keeps `.gitkeep`

`KEEP` becomes `[".git", ".claude", "node_modules", ".gitkeep"]`. `walk` skips names at any depth;
no solution state holds a `.gitkeep`, so nothing else is affected.

### D4. Reset empties instead of deleting, and leaves exactly `.gitkeep`

For the sandbox (same « looks like a dojo sandbox » guard as today), reset removes every entry
except `.gitkeep`, then writes an empty `.gitkeep` if it is missing, so the outer repo is clean even
when the participant deleted it. For the state folder, reset removes every entry and keeps the
folder. Wording moves from « supprimer » to « vider » (« Pour repartir de zéro, je viderais : »,
« Vidé : »), and the sandbox line says `.gitkeep` stays.

Reset leaves a folder alone when it is already at zero (sandbox: nothing but `.gitkeep`; state
folder: no entry). Without this, a second reset would refuse the emptied sandbox, because
`backlog/T1.md` is gone. After `--yes`, the welcome panel is written into the emptied state
folder, so `.dojo/` holds only `panel.json`.

### D5. The plan screen points to `npm run reset -- --yes`

The « existe déjà » block becomes: « Pour repartir de zéro, depuis dojo/ : », `npm run reset -- --yes`,
« puis relance claude dans dojo/. » (reset also clears the progression, so claude must restart, as
the README says). Lines stay within the band's 72 columns.

## Risks / Trade-offs

- [A sandbox created before this change] pulling the commit drops `.gitkeep` into it untracked, so
  `git status` there is dirty and the `clean` checks of gates 03–04 fail → workshop participants
  start from a fresh clone; for an author's old sandbox, `npm run reset -- --yes` then setup.
- [A stray `.DS_Store` in the placeholder folder] the sandbox counts as kept, and the setup skips
  the copy → gate 00's `template` check fails with its message, and the plan screen shows the reset
  command.
- [Terminal 2 opened before setup keeps the user's default model] the pinned Opus is only applied
  at session start → the existing « garde Opus dans tes deux terminaux » warning stays as is.
