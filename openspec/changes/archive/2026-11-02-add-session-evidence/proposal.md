# Proposal

## Why

⭐⭐⭐ rewards « the participant's own touch » (design §5.5): a rule in the skill that comes from
neither the seed prompt nor the contract. The judge (`dojo-gate`, design §8.1) only sees the
skill, so it cannot tell a rule the participant asked for from a rule skill-creator added by
itself. In steps 1 and 2, rules written by skill-creator alone earned ⭐⭐⭐, which breaks the
challenge rule of add-step-2-implement (a pasted Brief earns ⭐ at most). Rubric 02 already
requires the rule to show in the diff; what is missing is proof that the participant asked for
it. Claude Code keeps every session of the sandbox on disk, with what the participant typed.
This change lets the judge read that, and must land before the author plays step 2.

## What Changes

- **Session extract** (`dojo/tools/sessions.ts`, run through `npx tsx tools/dojo.ts sessions`):
  a deterministic tool that finds the Claude Code sessions of the sandbox
  (`~/.claude/projects/<encoded sandbox path>/*.jsonl`) that mention `<p>-<skill>` since the
  window start (the journey's `startedAt`), and prints a short text: what the
  participant typed or pasted, the slash commands they ran, and their answers to skill-creator's
  questions. Injected skill text, subagent hand-backs, tool output and sidechains are left out.
  Unit tests on JSONL fixtures, plus one try on the author's real sessions.
- **Best effort.** The format is internal and may change, so only the judge uses the extract,
  and reading it never stops the dojo. No gate check reads it. With no session found (folder
  missing, unknown format, nothing in the window), or when reading fails in any way (unreadable
  file, unexpected error, the judge's command denied or failing, `DOJO_SESSIONS=off`), the judge
  works exactly as today: less precise on the touch, but the gate, the stars and the panels all
  work. Sessions that can be read are used even when others cannot.
- **Judge and rubrics 01 and 02** (`## Touche perso`): when the extract has sessions, a touch
  counts only if the participant asked for the rule themselves, in their own words, in a typed
  message or a free-text answer. A suggestion of skill-creator counts when the participant
  explicitly picked the option that carries the rule among other options offered; a general
  confirmation (« oui », « ok », a lone option) does not count. A rule edited by hand
  in `SKILL.md`, absent from every session, does not count either. Text the
  participant pasted from the dojo (seed, Brief, Améliorer, hints) is never their own rule.
  When a rule matches `## Touche perso` but the participant never asked for it, the tip says so
  without writing a rule for them.
- **Context for the judge**: `dojo.ts context` adds `skill` (`<p>-<skill>`) and `since`; the
  eval harness passes the same fields. `dojo-gate` runs the extract during its judging step.
- **Permissions**: the author adds to `dojo/.claude/settings.json` the read rule for
  `~/.claude/projects/**` and `Bash(git -C * log *)`, `Bash(git -C * show *)` (the latter two
  still pending from add-step-2-implement). Auto mode forbids Claude from editing that file, so
  this is a task for the author.
- **Transparency**: one line in step 0's welcome (`dojo/steps/00-setup.md`, `## Bienvenue` and
  `## Bandeau` → `### Bienvenue`) says that the judge reads the sandbox sessions. No opt-out. The ⭐⭐⭐ Améliorer text of step 2 gains one line: the rule must come from
  the participant, asked in Terminal 2.
- **Evals**: the `claude -p` build sessions have their JSONL too, so the harness gives the judge
  the build window. New level `pasted` (Brief and every Améliorer text pasted, no own rule),
  expected ⭐⭐. The contract level, whose rules come from skill-creator, stays below ⭐⭐⭐; the
  own level, whose rule is typed, reaches ⭐⭐⭐. Step 1 participants are re-run because rubric 01
  changes.
- **Process** (design §14): eval loop, then hand-off to the author, whose acceptance test is
  played inside the step 2 play-through.

Out of scope: any gate check on sessions, reading assistant messages or subagent transcripts,
sessions of other folders than the sandbox, anti-cheating (design §12).

## Capabilities

### New Capabilities

- `dojo-session-evidence`: the session extract (where sessions are found, what it keeps and
  leaves out, its window and output), its use by the judge only, the fallback without session,
  and the dojo settings that allow the judge's reads.

### Modified Capabilities

- `dojo-gates`: *Judge only after a pass* — the touch needs the participant's request when
  sessions exist.
- `dojo-step-plan`: *Rubric 01* — the own touch must come from the participant.
- `dojo-step-implement` (from add-step-2-implement, not archived yet): a requirement added for
  rubric 02 and the ⭐⭐⭐ text.
- `dojo-evals`: the `pasted` level and the session window passed to the judge (added
  requirements, so they do not collide with add-step-2-implement's modified ones).
- `dojo-setup`: the welcome tells that the judge reads the sandbox sessions.

## Impact

- New: `dojo/tools/sessions.ts` (+ `sessions.test.ts`), fixtures under
  `dojo/tools/fixtures/sessions/`.
- Changed: `dojo/tools/dojo.ts` (`sessions` command, `context` fields),
  `dojo/.claude/agents/dojo-gate.md`, `dojo/rubrics/01.md`, `dojo/rubrics/02.md`,
  `dojo/steps/00-setup.md`, `dojo/steps/02-implement.md`, `dojo/evals/lib.ts`, `run.ts`,
  `steps/02.ts`, `README.md`, panel snapshots, `feedback/step-2.md`.
- By the author: `dojo/.claude/settings.json` (permissions).
- `dojo/steps/00-setup.md` is also edited by add-app-overview, in other sections: merge with
  care.
- Order: apply after add-step-2-implement's task 9.3 and before its task 9.4 (the author's
  play-through); archive after add-step-2-implement.

