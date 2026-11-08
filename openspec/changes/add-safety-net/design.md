# Design

## Context

See proposal.md (Why). What is on disk on a participant's laptop today, and what each trace
proves:

- `dojo/.dojo/progress.json`: the state the band and statusline show. Plain JSON, easy to edit.
  It keeps per step `status`, `stars`, `attempts`, `hints`, `rescued`, `touch`, `bestStarsAt`,
  `openedAt`, plus `lastGate` (last result only, no history), `lastRescue`, `setupError`,
  `startedAt`.
- The dojo folder's Claude Code sessions,
  `~/.claude/projects/<encoded dojo path>/*.jsonl` (Terminal 1). Every `/dojo gate` appears as a
  user event `<command-name>/dojo</command-name> <command-args>gate</command-args>` with its
  timestamp, followed by a Bash `tool_use` running `tools/dojo.ts record-gate` whose
  `tool_result` holds the full result screen: the checks (✓/✗), the stars and the menu (e.g.
  « ⭐ Améliorer pour la 3ᵉ étoile »). Checked on the author's sessions of 2026-11-01/03.
- Band buttons other than ✅ Vérifier and 🔍 Compare (hint, advance, rescue, replay) run the tool
  through the mod's `process.run`, so they leave **no** session trace. A rescue does leave the
  sandbox commit `dojo: rescue step N` (`tools/rescue.ts`) and `.mine/step-N/`; a freeze leaves
  `dojo: plan T1` / `dojo: implement T1`.
- The sandbox sessions (Terminal 2): `npx tsx tools/dojo.ts sessions --sandbox … --skill … [--since …]`
  already extracts the participant's typed messages and commands per skill (add-session-evidence).
- The sandbox itself: skills under `.claude/skills/<p>-*`, `.sdd/`, git log.

Constraints: the dojo settings deny `Read(/solutions/**)` and `Read(/gates/acceptance/**)`;
Bash commands outside the allowlist prompt. The facilitator is at the keyboard for both commands.

## Goals / Non-Goals

**Goals:**
- Two conductor entries and one agent, prompt-only: no TypeScript, no new tool command, no test
  to maintain.
- A check good enough to catch the obvious cheat (a step or stars edited into `progress.json`),
  answered in under a minute.
- A doctor that turns the journey's state into « what happened » and « what to do », with the
  exact button or command.

**Non-Goals:**
- Tamper-proofing (signatures, hashes, a gate history in `progress.json`). If the check is ever
  needed often, that is a later change.
- Catching a participant who forges session files or runs the gate on someone else's sandbox.
- Fixing anything automatically, or any band button or screen for these commands.
- Re-running gates of past steps (the sandbox has moved on since; a later step can legitimately
  break an earlier gate's check).

## Decisions

**D1. One new agent `dojo-facilitator`, two modes, not `dojo-tutor`.** The tutor speaks to the
participant (« tu », no solutions, its own policy on the own touch) and reads only the sandbox.
The facilitator agent speaks to the facilitator, reads `.dojo/` and both session folders, and may
name commands that reset or rescue. Mixing both audiences in one prompt would weaken the tutor's
rules. Alternative rejected: the conductor doing it inline, which would fill Terminal 1's context
with raw session lines. Tools: `Read, Grep, Glob, Bash` like the other agents (this CLI build may
lack Grep/Glob: the prompt says to use `grep`/`ls` through Bash then); `model: opus`.

**D2. The conductor relays, the band stays.** `/dojo check` and `/dojo doctor` dispatch
`dojo-facilitator` with « Mode check. » / « Mode doctor. » and relay its answer as is, like
`/dojo compare`. They do not call `panel`, so the band keeps its screen. No `context --gate`
guard: both work on any step, a finished journey, the bonus and before any journey (doctor then
says there is no journey and points to the welcome screen).

**D3. Check: « backed » by the dojo sessions or git, nothing else.** For each step with status
`passed`:
1. rescued → backed if the sandbox log has `dojo: rescue step N`;
2. otherwise → backed if a dojo session holds a `record-gate` result for step N that passed
   (result screen with ✓ checks and a PASS menu, « 🚀 Étape suivante »), and the best stars seen in
   those results are ≥ the stars in `progress.json`;
3. also flag: `touch` set while no PASS result for that step mentions a ⭐⭐⭐ / own touch;
   `attempts` far below the number of gate runs found is fine (several sessions), far above is not
   suspicious either (failed runs) — attempts are not checked.
Recipe for the agent: `ls` the session folder (encoded path: every non-alphanumeric character of
the real path becomes `-`, as in `tools/sessions.ts`), then `grep -l record-gate`, then read only
the matching results with `grep -o` around `record-gate` / the result screen, never the whole
files. Achievements and belts derive from steps, so they are not checked separately.
Output: line 1 `✅ cohérent` or `⚠️ à vérifier (n étape(s))`; then one line per suspicious or
unreadable step: `Étape N — progress : ⭐⭐⭐ · traces : aucune exécution du gate` ; then one line
on what was read (k sessions dojo, git log). Missing traces → « pas de trace lisible », never
« triche ». The facilitator judges.

**D4. Doctor: state first, sessions only when needed.** Order of reading:
`npx tsx tools/dojo.ts context` (prefix, sandbox, step, lastGate, mineDir), `progress.json`
(screen, setupError, attempts and hints of the current step, finished), `panel.json` (exists?
note?), then the sandbox (`git status`, `git log --oneline -10`, the step's skill folder), and
only if still unclear the last dojo session's tail and the sandbox sessions extract for the
current skill. Output: « Ce qui s'est passé » (≤ 4 short sentences) then « Pour débloquer » (numbered,
each action prefixed with where: 🎛 bandeau / T1 / T2, with the command). Known blocks to cover in
the prompt with their fix: setup error (retry `setup-check`, install skill-creator, `npm ci`),
gate FAIL loop (read the failed check; T2 re-run of the skill; 🛟), no band (`/dojo`, `claude`
from `dojo/`, CLI version from facilitator notes), dirty or detached sandbox (git commands in T2),
journey on a wrong screen (`/dojo`), broken `progress.json` (`npm run reset` as last resort, with
the warning that it deletes the sandbox). The doctor may name rescue and reset to the
facilitator; it never runs them (D5).

**D5. Read-only by prompt and by tools policy.** The agent prompt forbids any write, any
`tools/dojo.ts` command other than `context` and `sessions`, and running the participant's
skills or tests. It may not read `solutions/` or `gates/acceptance/` (settings already deny the
Read tool; the prompt also forbids Bash reads there). No settings change: grep/git calls outside
the allowlist prompt the facilitator, who is at the keyboard. Adding `Bash(grep *)` to the allowlist
was rejected: it would let participant sessions grep `solutions/` without a prompt.

**D6. Not advertised to participants.** No band button, not in the README or step files; one
bullet in `facilitator/notes.md`. A participant who types it only gets a read-only report.

## Risks / Trade-offs

- [Session format changes in a later Claude Code] → the check says « pas de trace lisible » and
  falls back to git; the facilitator decides. Same best-effort stance as `dojo-session-evidence`.
- [Sessions deleted or `CLAUDE_CONFIG_DIR` elsewhere] → the agent reads `$CLAUDE_CONFIG_DIR` first,
  then `~/.claude`; missing folder is reported, not judged.
- [A gate run in a session that was later replayed (🔄 Rejouer)] → still a real PASS at that time;
  fine for « backed ».
- [LLM misreads long session lines] → the recipe greps only the `record-gate` results; output
  stays a hint for the facilitator, not an automatic sanction.
- [Permission prompts during the check] → accepted (facilitator present); listed in the notes
  bullet if it proves annoying.

## Open Questions

- None blocking. The exact wording of the notes bullet is settled at apply time with the author.
