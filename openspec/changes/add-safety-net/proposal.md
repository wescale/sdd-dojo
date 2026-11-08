# Proposal

## Why

During the workshop the facilitator walks up to a participant's laptop with two questions and
no time: « is this progression real? » (a hand-edited `dojo/.dojo/progress.json` would give stars,
belts and achievements nobody earned) and « why is this person stuck, and what do I do now? ».
Today the only answers are reading JSON and session files by hand. A light safety net, run by
the facilitator in the participant's Terminal 1, answers both in the chat in under a minute. The
author hopes never to need it, so it stays an LLM reading what is already on disk: no new
scoring, no signature, no state.

## What Changes

- New `/dojo check` (facilitator only): an agent compares the progression the dojo shows
  (`progress.json`: passed steps, stars, rescues, touches) with the traces the participant could
  not have produced by editing a file: the gate runs recorded in the dojo's Claude Code sessions
  (Terminal 1), the participant's sandbox sessions (Terminal 2) and the sandbox git history
  (`dojo: rescue step N`, `dojo: plan T1`…). It answers in the chat, in French, with a one-line
  verdict (✅ cohérent / ⚠️ à vérifier) and one line per step that does not match.
- New `/dojo doctor` (facilitator only): an agent reads the journey (current step and screen,
  last gate and its failed checks, setup error, last rescue), the sandbox state and the recent
  sessions, then says in the chat, in French, what went wrong in at most four short sentences and the
  actions that unblock the participant (band buttons, commands to run, where to run them).
- Both are read-only: they change nothing in `.dojo/`, the sandbox or the band, and the band
  shows no button for them. The facilitator notes get one line pointing to them.

## Capabilities

### New Capabilities

- `dojo-safety-net`: the facilitator's `/dojo check` (progression vs. session and git traces)
  and `/dojo doctor` (why the participant is stuck and how to unblock them), read-only, answered
  in the chat.

### Modified Capabilities

- `dojo-conductor`: the « Agent actions through /dojo » requirement adds `/dojo check` and
  `/dojo doctor`, which answer in the chat instead of redrawing the band.

## Impact

- `dojo/.claude/skills/dojo/SKILL.md`: two new entries.
- `dojo/.claude/agents/dojo-facilitator.md`: new read-only agent (Opus) with the two modes.
- `dojo/facilitator/notes.md`: one bullet under « Pendant l'atelier ».
- No change to `tools/`, gates, scoring, the band, step files or rubrics; no new tests beyond a
  manual run on a real journey (the author's own `dojo/.dojo/` and sessions).
