# Design

## Context

See proposal.md (Why). Current state, add-step-2-implement applied up to task 9.3:

- `dojo-gate` (`dojo/.claude/agents/dojo-gate.md`) reads the rubric, the step file (seed,
  contract), the skill, the artifacts and, for step 2, `git -C <sandbox> log/show`. Its input is
  `{ step, prefix, sandboxPath, contentRoot }`, from `npx tsx tools/dojo.ts context` or from the
  eval harness (`gateOnce` in `evals/run.ts`).
- `progress.json` has `startedAt` (journey) and per step `openedAt`.
- The dojo settings allow `Bash(npx tsx tools/dojo.ts *)` and `Bash(npx tsx gates/run.ts *)`
  only. The `git -C` calls of the judge are not allowed yet: in a headless eval they are denied.
- Observed on the author's machine (Claude Code 2.1.314 and 2.1.316), read-only:
  - Sessions live in `~/.claude/projects/<dir>/<sessionId>.jsonl`, where `<dir>` is the real
    path of the working folder with every non-alphanumeric character replaced by `-`
    (`/private/var/folders/bj/_kbd…/T/dojo-eval-contract-B4DOCL` →
    `-private-var-folders-bj--kbd…-T-dojo-eval-contract-B4DOCL`). Subagent transcripts are in
    `<sessionId>/subagents/*.jsonl`. Files weigh 200–900 KB.
  - One JSON event per line. Participant events have `"type":"user"`, `timestamp`, `cwd`,
    `sessionId`, `version`. `message.content` is a string (typed or pasted text, or a command
    `<command-message>…</command-message><command-name>/dp-plan</command-name><command-args>T1</command-args>`)
    or an array (`tool_result`, or text a skill injects).
  - Not the participant, yet `"type":"user"`: `isMeta: true` events (skill text « Base
    directory for this skill… », `<system-reminder>`, and subagent hand-backs « Another Claude
    session sent a message », which also carry `origin.kind: "peer"`, `promptSource: "system"`),
    `<local-command-caveat>` and `<local-command-stdout>` strings. Newer events carry
    `origin.kind: "human"` and `promptSource: "typed"`, older ones do not.
  - Answers to `AskUserQuestion` come back as a `tool_result` whose event has
    `toolUseResult.answers` (`{ "<question>": "<label picked or free text>" }`) and
    `toolUseResult.questions` (with the options). The `tool_result` text starts with « The user
    answered: ».
  - The participant also drives skill-creator by command
    (`/skill-creator:skill-creator <args>`), and improves a skill in a later session.
  - The eval harness's `claude -p` builds keep their sessions (no `--no-session-persistence`),
    under the temp sandbox's folder.

## Goals / Non-Goals

**Goals:**
- A pure, unit-tested extractor; the judge reads its short text, never raw JSONL.
- Any surprise in the format degrades to today's behaviour, never to a failed gate.
- The evals prove the ceiling with the real build sessions, at no extra model cost beyond the
  new `pasted` level.

**Non-Goals:**
- Reading the assistant's messages or tool calls to decide where a rule came from (a rule edited by hand does not count).
- Detecting a participant who builds the skill outside the sandbox folder (design §12).
- Showing the participant's own quote on the result screen: `judge.touch` stays the quote from
  the skill, the JSON shape and `scoring.ts` do not change.

## Decisions

### D1. Where the extractor looks

- Config folder: `$CLAUDE_CONFIG_DIR` when set, else `~/.claude`; then `projects/`.
- Folder name: `realpathSync(sandbox)` with `/[^A-Za-z0-9]/g` → `-`. When that folder does not
  exist, scan `projects/` for folders whose name starts with the first 100 characters of the
  encoded path (Claude Code may shorten very long names) and keep events whose `cwd` is the
  sandbox's real path or below it.
- Only `<dir>/*.jsonl`, never `<dir>/<id>/subagents/`. Events with `isSidechain: true` are
  skipped too.

*Alternative rejected:* scanning every project folder for `cwd` matches. Slow (the author has
~150 folders) and pointless when the name rule holds.

### D2. Which sessions

A session is kept when its file contains `<p>-<skill>` anywhere (participant text, assistant
text or tool calls, e.g. a write to `.claude/skills/dp-implement/SKILL.md`) and has at least one
participant message in the window. Matching the whole file, not only the participant's text,
keeps an improvement session where the participant typed « améliore mon skill » without its
name. The window starts at the journey's `startedAt`; in the evals, at the
sandbox's creation time. Messages before the start are dropped, even inside a kept session.

### D3. What counts as the participant's words

Kept, from `"type":"user"` events not `isMeta`, not sidechain, and whose `origin.kind` (when
present) is neither `peer` nor `system`:
- a string content: typed or pasted text. Strings starting with `<local-command-`,
  `<system-reminder>`, `[Request interrupted`, or « Another Claude session sent a message » are
  dropped;
- a command string: printed as `/name args`. Built-in commands without arguments (`/exit`,
  `/clear`, `/model`…) are dropped;
- an `AskUserQuestion` answer: for each question in `toolUseResult.answers`, the question and
  the answer, marked `picked` when it equals an option label (with that option's description,
  then the other labels offered, so the judge sees that it was a choice) or `free text`
  otherwise. Without `toolUseResult`, the `tool_result` text starting with « The user
  answered » is kept as is. A refused question whose text holds the participant's words is kept
  as `free text`.
- Everything else (other `tool_result`s, array text blocks, images) is dropped.

A line that is not JSON, or lacks `type`/`timestamp`, is skipped. A kept session where no line
had the fields above counts as « unknown format » (spec: *Explicit absence of evidence*).

### D4. Output

```
sessions of dp-implement in /…/sandbox since 2026-11-01T12:30:00Z: 2 (claude 2.1.316)
(3 older messages left out)

## session 30bba5b1 · 12:40–14:01 UTC
[12:40] typed: Utilise skill-creator pour créer un skill nommé "dp-implement". …
[12:52] answer (picked): « Où chercher les risques ? » → « Ticket seul » (Les risques viennent du ticket…) ; other options: « Ticket et code », « Code seul »
[12:55] answer (free text): « Seuil de couverture ? » → « 90 % sur les fichiers modifiés »
[13:02] command: /dp-implement T1
```

Or one line: `no session: <reason>` (`no folder for /…/sandbox`, `no session mentions
dp-implement since …`, `unknown format in 2 session(s)`). Labels are English (the judge reads
them, the participant never does). Bounds: 4,000 characters per message (cut with `…`),
24,000 in total, dropping the oldest messages first, as the build paste is followed by the
improvements that matter most. Exit 0 in every case but a usage error (2).

Best effort (D4b): `extractSessions` never throws. Each file is read in its own `try`; a file
that fails is skipped and counted (`(1 session skipped: unreadable)` under the header). An
error outside the per-file loop (listing the folder, resolving the real path) becomes
`no session: error <message>`. Files over 20 MB are skipped and counted the same way, so a
huge log cannot stall the judge. `DOJO_SESSIONS=off` short-circuits to `no session: disabled`,
a switch for the facilitator if a Claude Code release breaks the format, and for the evals
check below. The participant never sees these reasons: the judge only reads them.

### D5. Command and library

`tools/sessions.ts` exports `extractSessions({ configDir, sandbox, skill, since })` → `{ text,
sessions, messages, reason? }`, pure apart from reading files. `tools/dojo.ts sessions --sandbox
<path> --skill <name> [--since <iso>]` prints `text`. Going through `dojo.ts` reuses the existing
allow rule `Bash(npx tsx tools/dojo.ts *)`; the command needs no `progress.json`, so the evals
use it as is.

*Alternative rejected:* embedding the extract in `context`. It would bloat every conductor call
that reads the context (the tutor too); the judge needs it only on a PASS.

### D6. Judge input and `dojo-gate`

- `dojo.ts context` adds `skill: "<prefix>-<step.skill>"` (omitted when the step has no skill)
  and `since: p.startedAt`. `gateOnce` adds the same two fields, with `since` = the time the
  participant's sandbox was made.
- `dojo-gate.md`, § 2 Judge: a 5th read, `npx tsx tools/dojo.ts sessions --sandbox <sandboxPath>
  --skill <skill> [--since <since>]` (skipped when `skill` is missing). Then, for `touch`: when
  the extract has sessions, the rule must be asked in the participant's own words in a `typed`
  message, a command's arguments or a `free text` answer, in substance (skill-creator rewords),
  or by a `picked` answer that chose, among at least two options offered, the option that
  carries the rule. A general confirmation (a bare « oui », « ok », a question with a
  single option) or a passage that copies the seed, the Brief, an Améliorer text or a hint does
  not count. `good` names the message that asked for it (time and a few
  words). With a rule that fits `## Touche perso` but was never asked, the tip says that the rule
  must come from them. With `no session`, or when the command is denied, fails or prints
something unusable, judge as before, never retry more than once, and never mention the failure
in the participant's tip.
- The judge does not read the JSONL files; the read permission (D8) covers a check of a cut
  message only.

### D7. Rubrics

`## Touche perso` of `rubrics/01.md` and `rubrics/02.md` gains one paragraph, in French, that
states the D6 rule (« La règle doit venir du participant… »), the cases that do not count, and
the fallback without session. The existing exclusions (seed, contract, Améliorer, skill-creator
habits) stay: they also apply when there is no session.

### D8. Permissions (by the author)

Auto mode refuses Claude's edits to `.claude/settings.json`, so task 5.1 asks the author to add
to `dojo/.claude/settings.json` → `permissions.allow`:

```json
"Read(~/.claude/projects/**)", "Bash(git -C * log *)", "Bash(git -C * show *)"
```

The dojo session and the headless `dojo-gate` both run from `dojo/`, so one file covers the
band and the evals. A participant with `CLAUDE_CONFIG_DIR` set elsewhere loses only the Read
rule; the extractor itself runs under the `dojo.ts` rule.

### D9. Participant texts

- Step 0, `## Bandeau` → `### Bienvenue` and `## Bienvenue` (two lines, ≤ 70 columns):
  « 🔍 Pour les étoiles, le juge lit aussi ce que tu tapes dans tes » /
  « sessions Claude Code du terminal 2 (le dossier sandbox). »
- Step 2, `## Améliorer` → `### ⭐⭐⭐`, a third bullet: « - cette exigence, dis-la toi-même
  à Claude dans le terminal 2 : » / « une règle que skill-creator ajoute seul ne compte pas. »
- The content tests already check every band line ≤ 70 columns for a 6-letter prefix.

### D10. Evals

- `Level` gains `pasted`: the Brief, `### ⭐⭐` and `### ⭐⭐⭐`, no `ownRule`. `levelsOf` adds it
  after `improve` when the step has `## Améliorer`. `DEFAULT_EXPECT.pasted = [2]`.
- `makeSandbox` (or `participant`) records the creation time; `gateOnce` passes `skill` and
  `since`. Each participant row's detail says how many sessions the extract found, so a silent
  fallback (« no session ») shows in the report.
- The build prompt's harness tail (English, « You are running without a human… ») is part of
  the participant's message; it holds no rule, so nothing changes for the judge.
- Step 2: full run. Step 1: `--only participants` and the judge repeats, since rubric 01
  changes (no step 1 `pasted` level: it has no `## Améliorer`).

### D11. Process (design §14)

Build (tasks 1–6), eval loop on steps 2 and 1 (at most 3 rounds, stop after the first all-green
round, as for step 2), then hand-off: `feedback/step-2.md` gains a « Preuve des sessions »
section, and the author's acceptance test runs inside the step 2 play-through (add-step-2-implement
task 9.4).

## Risks / Trade-offs

- [Claude Code changes the session format] → the extractor reports « unknown format », the judge
  falls back to today's behaviour, and the eval report shows « no session ». Gates never depend
  on it.
- [The fallback reopens the gap: no session means a lenient judge] → accepted (§12). A sandbox
  used normally always has sessions.
- [The judge matches a rule « in substance » differently between runs] → the judge-stability
  eval (3 runs) covers it; the rubric gives the examples.
- [A rule written by hand in `SKILL.md` loses ⭐⭐⭐] → accepted; the ⭐⭐⭐ text and the welcome line tell
  the participant to ask Claude.
- [Privacy: the judge model reads what the participant typed in the sandbox] → said at the
  welcome, with no opt-out; only the participant's messages, never stored by the dojo, on their own machine.
- [Big paste followed by many small messages exceeds the bound] → oldest dropped first and
  counted; the bound is far above a typical build session (~3–6 KB of participant text).
- [`00-setup.md` is also edited by add-app-overview] → this change touches only the two
  Bienvenue sections; rebase on whichever lands first.
- [`dojo-step-implement` exists only in add-step-2-implement] → archive add-step-2-implement
  first; this change's delta for it is ADDED only.

## Migration Plan

Additive. The author adds the permissions (task 5.1) and restarts the dojo session so that the
settings load. No sandbox reset is needed. Rollback: revert the commit; the permissions can stay.
