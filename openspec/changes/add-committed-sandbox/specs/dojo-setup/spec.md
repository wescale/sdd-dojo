# Spec Delta

## ADDED Requirements

### Requirement: Sandbox folder in the clone
The repo SHALL commit an empty placeholder `sandbox/.gitkeep`, so `sandbox/` exists right after
the clone and terminal 2 can be opened in it before the setup. The repo SHALL ignore everything
else under `sandbox/`.

#### Scenario: Fresh clone
- **WHEN** the participant clones the repo
- **THEN** `sandbox/` exists and holds only `.gitkeep`

#### Scenario: Sandbox after setup
- **WHEN** the setup has filled `sandbox/` and the participant has worked in it
- **THEN** the repo's `git status` lists nothing under `sandbox/`

## MODIFIED Requirements

### Requirement: Setup operation
On confirmation, the setup SHALL copy `dojo/sandbox-template/` to `../sandbox` without
`node_modules`, install dependencies from the lockfile, create a git repo with one initial
commit (prefix as committer name), create the progress file with the prefix, then run gate 00.
A `../sandbox` that is missing, empty, or holds only `.gitkeep` SHALL get this full setup. The
placeholder SHALL stay in place, out of the sandbox's git: it is not in the initial commit and
never makes the sandbox's `git status` dirty.

#### Scenario: Clean setup
- **WHEN** the participant confirms and `../sandbox` does not exist
- **THEN** `../sandbox` holds the template, its `git log` has exactly one commit, and gate 00 runs

#### Scenario: Setup in the committed placeholder folder
- **WHEN** the participant confirms and `../sandbox` holds only `.gitkeep`
- **THEN** the plan is the new-sandbox plan, `../sandbox` holds the template and `.gitkeep`, its one commit does not contain `.gitkeep`, and its `git status` is clean

#### Scenario: Setup in an empty folder
- **WHEN** the participant confirms and `../sandbox` is an empty folder
- **THEN** the plan is the new-sandbox plan and `../sandbox` holds the template with one commit

### Requirement: Existing sandbox kept
The setup SHALL never delete or overwrite an existing `../sandbox`. If one exists, the plan SHALL
say so, skip the copy, run only the missing steps (dependencies, git repo), and show the command
the participant can run to delete it for a fresh start.

#### Scenario: Sandbox already there
- **WHEN** `../sandbox` exists with a modified `src/app.ts`
- **THEN** the plan says the sandbox is kept, the file is unchanged after setup, and the screen shows `npm run reset -- --yes` for a fresh start without running it

### Requirement: Start over
`npm run reset` SHALL list what it would delete, and `npm run reset -- --yes` SHALL empty the
journey's sandbox (only a dojo sandbox outside `dojo/`) keeping its `.gitkeep`, and empty `.dojo/`,
then write the welcome panel. Both folders SHALL stay in place, so a mount point keeps working,
and the repo's `git status` SHALL be clean afterwards. A sandbox holding only `.gitkeep` and an
empty `.dojo/` SHALL count as already at zero: a reset then lists nothing to empty and refuses
nothing.

#### Scenario: Reset after a play-through
- **WHEN** the participant runs `npm run reset -- --yes`
- **THEN** the sandbox holds only `.gitkeep`, `.dojo/` holds only the welcome panel, and the band shows the welcome screen

#### Scenario: Repo clean after a reset
- **WHEN** the participant runs `npm run reset -- --yes` after a play-through
- **THEN** the repo's `git status` is clean, `sandbox/.gitkeep` included

#### Scenario: Second reset
- **WHEN** the participant runs `npm run reset` again after a reset
- **THEN** it says « rien : le dojo est déjà à zéro » and shows no « pas touché » line
