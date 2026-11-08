# dojo-safety-net Specification

## Purpose
Gives the facilitator a light safety net on a participant's laptop: `/dojo check` tells whether
the progression matches what really happened, `/dojo doctor` explains why the participant is
stuck and how to unblock them. Both answer in the chat and change nothing.

## Requirements

### Requirement: Progression check against traces
`/dojo check` SHALL compare the progression in `.dojo/progress.json` (each passed or rescued
step, its stars, attempts, touch) with traces outside it: gate runs in the dojo folder's Claude
Code sessions, the participant's sandbox sessions, and the sandbox git history. A passed step
SHALL count as backed when a gate PASS for it appears in the dojo sessions, or a rescue commit
for it appears in the sandbox history.

#### Scenario: Honest journey
- **WHEN** steps 1 and 2 are passed in `progress.json` and the dojo sessions hold a gate PASS for each
- **THEN** the answer starts with « ✅ cohérent » and lists no step

#### Scenario: Step passed by editing the file
- **WHEN** `progress.json` marks step 3 passed with ⭐⭐⭐ and no dojo session holds a gate run for step 3, and the sandbox has no `dojo: rescue step 3` commit
- **THEN** the answer starts with « ⚠️ à vérifier » and names step 3 with the missing trace

#### Scenario: Rescued step
- **WHEN** step 2 is marked rescued with one star and the sandbox has the commit `dojo: rescue step 2`
- **THEN** step 2 counts as backed

#### Scenario: Stars above the recorded runs
- **WHEN** `progress.json` gives step 1 ⭐⭐⭐ while every gate run recorded for step 1 shows at most ⭐⭐
- **THEN** the answer names step 1 and the gap between the two

### Requirement: Check stays a hint, not a verdict
`/dojo check` SHALL say what it could not read (no session folder, unreadable session) and SHALL
then report the step as « pas de trace lisible » rather than as cheating. It SHALL never change
the progression, the band or the sandbox.

#### Scenario: Sessions deleted
- **WHEN** the dojo folder has no session file in the Claude configuration folder
- **THEN** the answer says that the sessions are missing, lists the steps it could only check against git, and changes no file

### Requirement: Doctor explains the block and how to unblock
`/dojo doctor` SHALL read the journey (current step and screen, last gate with its failed checks
and tip, setup error, last rescue), the sandbox state and the recent sessions, and SHALL answer
with what went wrong in at most four short sentences, then numbered actions, each naming where it is
done (a band button, Terminal 1 or Terminal 2) and the exact command when there is one.

#### Scenario: Gate keeps failing
- **WHEN** the last gate of step 2 failed on `ticked` three times in a row
- **THEN** the answer says that the tasks of T1 are not all ticked, and gives the actions (re-run the skill in Terminal 2, or 🛟 Sauve-moi in the band)

#### Scenario: Setup failed
- **WHEN** the journey is on step 0 with a setup error from `npm ci`
- **THEN** the answer quotes the failing command and its last lines, and gives the command to retry from Terminal 1

#### Scenario: Band missing
- **WHEN** no `.dojo/panel.json` exists although a journey exists
- **THEN** the actions include running `/dojo` in Terminal 1 and checking that `claude` was started from `dojo/` with a recent enough Claude Code

### Requirement: Doctor is read-only
`/dojo doctor` SHALL never run a fix itself: it SHALL not edit `.dojo/`, the sandbox or the
skills, run the participant's skills or tests, or press a band action. The facilitator applies
the actions.

#### Scenario: Fix suggested, not applied
- **WHEN** the doctor finds that the sandbox has uncommitted changes that make the gate fail
- **THEN** it gives the `git` command to run in Terminal 2 and the sandbox is unchanged after it

### Requirement: Facilitator answer in the chat
Both commands SHALL answer in the chat of Terminal 1, in French, addressed to the facilitator,
in at most 20 lines, citing files as `path:line` when useful. The band SHALL keep the screen it
showed and SHALL offer no button for either command.

#### Scenario: Band unchanged
- **WHEN** the facilitator types `/dojo doctor` while the band shows the step 3 brief
- **THEN** the answer appears in the chat and the band still shows the step 3 brief with the same buttons

### Requirement: Facilitator notes mention the safety net
`dojo/facilitator/notes.md` SHALL name `/dojo check` and `/dojo doctor` in its « Pendant
l'atelier » part, in one bullet, without adding a part.

#### Scenario: Notes stay at five parts
- **WHEN** the facilitator opens `dojo/facilitator/notes.md`
- **THEN** « Pendant l'atelier » has a bullet naming both commands, and the notes still hold five parts
