# Design

## Context

See proposal.md for the motivation. Current state:

- `tools/dojo.ts` returns a `ScreenOutput` (`{ screen, text, menu }`) for every command; `format`
  prints the text with a last `§MENU {json}` line. Screens are 63 columns wide, with rules,
  banners and long texts (`screens.ts`, 15 builders). Progress keeps `{ step, screen }`, and
  `currentScreen` rebuilds the screen on resume.
- `.claude/skills/dojo/SKILL.md` prints screens, asks menus with `AskUserQuestion`, maps actions to
  tool commands, runs the gate flow (`dojo-gate` agent, then `record-gate`) and the rescue compare
  (`dojo-tutor`), and holds the solution policy.
- The statusline and SessionStart hook are plain Node (`statusline.mjs`, `session-start.mjs`).
- Spike results (2026-10-31, CLI 2.1.316, throwaway mod `dojo-band` in the session's mods folder):
  an `AbovePrompt` band draws, stays during model turns and is hidden while `AskUserQuestion` is
  open; Buttons respond during a turn; `$.prompt.submit` refuses a text starting with `/`, while
  `$.command.run({ command: 'dojo' })` runs the skill; `$.ui.copy` copies multi-line text;
  `$.ui.log` is one line (newlines lost); an empty `Text` line is dropped. There is no Tabs element:
  tabs are Buttons. `$.process` is CLI only. A plugin folder in a project's `.claude/skills/<name>`
  is auto-loaded (plugin-authoring reference), not yet tried for this repo.

## Goals / Non-Goals

**Goals:**
- The band is a pure view: the tool decides everything it shows, including which command each
  button runs. The mod has no dojo logic to test twice.
- No model turn for deterministic actions: a hint or « Suite » answers in about a second.
- Every panel of steps 0 and 1 can be reviewed as text before play, and their size is tested.

**Non-Goals:**
- The Claude desktop app, VS Code and mobile surfaces (author's call: terminal only for now).
- A side pane, sounds, notifications.
- Replacing the statusline (kept for now).
- Rewriting the long texts: big picture, how it works and the step 1 brief go to the facilitator's
  presentation, which is not part of this change.

## Decisions

### D1. The panel is data the tool writes on every command

A new `tools/panel.ts` defines the panel and one builder per screen kind:

```ts
type Line = string | { text: string; tone: "ok" | "ko" | "warn" | "dim" | "accent" };
type Button = { label: string; hotkey: string; run: { tool: string[] } | { conductor: "gate" | "compare" } | { local: "pause" | "show-prompt" } };
type Panel = {
  title: string;                     // in the frame
  tabs: { flow: Line[]; brief: Line[]; progress: Line[] };
  buttons: Button[];
  input?: { placeholder: string; tool: string[] };   // value appended as the last argument
  prompt?: { text: string; file: string };           // for 📋 Copier and the 📋 Prompt view
  note?: Line;                                       // one line, e.g. a refused prefix
  status: string;                                    // the fixed last line
};
```

`ScreenOutput` gains `panel: Panel`. Each screen builder in `screens.ts` calls its panel twin, so
the menu's actions, labels and the panel's buttons come from one place. `dojo.ts`'s entry point
writes `.dojo/panel.json` (temp file, then rename) after every command that returns a screen, and
`dojo.ts panel` re-renders the current screen's panel (used by the mod at session start and by
`/dojo`).

Buttons carry the exact `argv` of the tool command (`["hint"]`, `["setup-plan", "--prefix",
"dp"]`, `["screen", "brief"]`), so the mod never maps action names. The existing `Action` union
stays the source: a single `buttonOf(option)` turns a menu option into a button, and actions
`gate`/`compare` become `{ conductor }`.

*Why:* one source of truth, testable with vitest like the rest of the tool. *Alternative:* the
mod parses the screen text. That keeps the long screens but puts parsing in an untestable place.

### D2. The mod is a thin view in `dojo/.claude/skills/dojo-band/`

Files: `.claude-plugin/plugin.json`, `hooks/hooks.json`, `hooks/register.tsx`, `types/index.d.ts`,
and `hooks/band.test.tsx`. State: one atom for the panel, one for the open tab, one for the busy
label.

- `session.start`: run `npx tsx tools/dojo.ts panel` in the session's directory, read
  `.dojo/panel.json`, store it.
- `ui.render` on `AbovePrompt`: draw layout B (frame with title, tabs row, tab content, buttons,
  note, status line), sized to `e.props.bodyColumns`. Empty lines are drawn as a single space.
- A button with `{ tool }`: set busy, `$.process.run(["npx", "tsx", "tools/dojo.ts", ...argv],
  { timeoutMs })` (5 minutes for `setup-apply`, 30 s otherwise), re-read the panel, clear busy,
  open Déroulement.
- A button with `{ conductor }`: set busy, `$.command.run({ command: "dojo", args })`; the busy
  label clears and the panel is re-read on `turn.complete`.
- `{ local: "pause" }` shows a one-line note; `{ local: "show-prompt" }` opens the 📋 Prompt view.
- `turn.complete`: re-read the panel (a gate, a `/dojo`, or a question that did not change it).
- Missing `tools/dojo.ts` in the session directory: one line « Lance claude dans le dossier
  dojo/ ». Process failure with no `node_modules`: one line « Lance npm ci dans dojo/, puis
  relance claude ». Unreadable panel: one line « Tape /dojo ».

*Why there:* a project's `.claude/skills/<name>` plugin loads with the session, so a fresh clone
needs nothing beyond `npm ci`. *Alternative:* a marketplace install (`/plugin install`), one more
step per participant and per update. Kept as the fallback if task 1 shows the project folder does
not load or asks for trust in a way participants would miss.

*Checked (2026-10-31, CLI 2.1.316, author's terminal):* the spike copied to
`dojo/.claude/skills/dojo-band/` loads in a fresh `claude` started in `dojo/`, with no question
asked; the band is drawn before anything is typed. A Button running
`$.process.run(["npx", "tsx", "tools/dojo.ts", "state"])` ran with no permission prompt: exit 0 in
690 ms. The marketplace fallback is not needed. Seen in passing: a button row wider than the
terminal is cut, so the buttons of a panel must fit in one row of 72 columns (D5).

### D3. Copy with two fallbacks

`📋 Copier le prompt` calls `$.ui.copy({ text, surface: e.surface })`. On success, the toast says
« 📋 Prompt copié. Rien à coller ? Il est aussi dans dojo/.dojo/prompts/step-1.txt ». On
`isCopied: false`, the band opens the 📋 Prompt view (prompt one line per row, then the path). The
tool writes `.dojo/prompts/step-N.txt` whenever it builds a brief panel. The 📖 Brief tab also has
a « 📋 Voir le prompt » button for the case where the terminal accepted the copy but did nothing.

*Why:* the spike showed `$.ui.log` loses newlines, so the band itself is the only multi-line
place; the file covers terminals where mouse selection is awkward.

### D4. The conductor shrinks; its rules move to `dojo/CLAUDE.md`

`SKILL.md` keeps three entries: `/dojo` (run `dojo.ts panel`, say one line such as « Le dojo est
dans le bandeau au-dessus du prompt. »), `/dojo gate` (the existing §3.1 flow; `record-gate` now
also writes the panel; one line at the end), `/dojo compare` (the existing §3.2; the answer is the
only text). No screen printing, no `AskUserQuestion`, no action table.

`dojo/CLAUDE.md` holds what must apply to typed questions: the sandbox is the participant's work,
the solution policy and its French reply, concept questions inline in at most 10 lines, file
questions to `dojo-tutor`, never print or reword a panel, and « the band shows the screens ».

*Why:* a question typed in the prompt does not load the skill, so its rules must be always on.
*Alternative:* a `prompt.compose` hook in the mod adding a system section. It works only while the
mod loads, and is harder to read and review than a file.

### D5. Panel content and size

Panels are summaries written for the band: Déroulement ≤ 9 lines, each line ≤ 72 columns (an
80-column terminal less the frame and the engine's marks). The welcome, big-picture and
how-it-works panels keep three to six lines each, since the facilitator presents the long
versions. A step brief's Déroulement is the ①–⑤ loop with the step's commands and the line
« ❓ Une question ? Tape-la dans le prompt. »; its Brief tab is the goal, the contract lines and
the prompt (or « 📋 Voir le prompt » when it does not fit). Gate results list the checks with
✓/✗, the judge's lines and the reward. The status line reuses the statusline's text.

*Decided with the author (2026-10-31):* the short texts live in the step files, in a required
`## Bandeau` section, so the long sections stay for the facilitator's presentation. A phase step's
section has `### Déroulement` (the ①–⑤ lines, `{prefix}` and `{ticket}` filled) and `### Brief`
(a one-line goal, then the contract as `- ` lines of at most 72 columns). The setup step's has
`### Bienvenue`, `### Vue d'ensemble` and `### Comment ça marche`. Steps 2–6 add theirs when they
are built.

*Look, after the author's first review (2026-10-31):* a rounded `Box` frame with padding; the
title in bold accent; the tabs as plain Buttons (`1: 🧭 Déroulement`, the open one bold, the
others dim) over a rule drawn thick under the open tab; an empty row between title, tabs, body,
buttons and status; the menu as bracketed Buttons (`[ ✅ Vérifier ]`, the first one primary),
wrapping if needed, the prompt's two buttons on a row of their own. Hotkeys work once the band
has the focus but are not drawn on the CTAs (four step buttons fit 70 columns only without
them). Lines are at most 70 columns: 80 less the engine's 5, the frame and padding (4) and one. The time on the step comes from
an `openedAt` stamp on the step record, set when the step opens, shown as the clock time it opened.
Rows are a target, not a limit (author, 2026-10-31): the band's height follows its content and the
engine scrolls a taller tree, so hints keep their full text. The size test holds every line to 72
columns; the gallery prints each panel's height for review.

`tools/panel.test.ts` renders every panel of steps 0 and 1 (all screens the gallery knows) and
checks the row and column limits. The gallery writes `.dojo/panels-step-N.txt`, each panel drawn
as the band would (frame, tabs one after the other), for the author's review.

### D6. The old text screens stay, unused by the conductor

`text` and the `§MENU` line stay in `ScreenOutput` for now: the gallery, `skill.test.ts` and the
existing screen tests rely on them. `--file` and `.dojo/screen.txt` (added for the welcome test)
are removed. Removing the text screens is left for a later cleanup once the band has been played.

## Risks / Trade-offs

- [The project-folder plugin does not load, or asks a question participants dismiss] → Task 1
  checks it in a fresh session first. Fallback: a local marketplace in the repo and one
  `/plugin install` line in the README, decided with the author before building further.
- [A participant's terminal is narrower than 80 columns] → Lines are written to 72 columns and the
  band wraps; the README asks for a wide terminal.
- [`npx tsx` start-up (~1 s) on each press] → Acceptable for a workshop. If it feels slow, the mod
  can call `node --import tsx` directly; not needed now.
- [A button pressed during a model turn] → Tool actions run at once; conductor actions are queued
  by the engine until the session is idle, and busy state blocks a second press.
- [The model still prints a screen after `/dojo gate`] → The skill says one line only; even if it
  prints more, the band shows the truth.
- [`$.ui.copy` reports success where nothing was copied (a terminal that ignores OSC 52)] → The
  toast always names the prompt file, and 📖 Brief keeps « 📋 Voir le prompt ».
- [The mod API is early access and may change between CLI versions] → The README pins a minimum
  version; `claude plugin validate` and the mod's tests run in `npm test`'s companion script.

## Migration Plan

No participant has used the dojo yet. The change lands on its own branch; rollback is a revert.
The author's play-through of steps 0 and 1 (moved from `add-step-1-plan`) is the acceptance.

## Open Questions

- The exact minimum CLI version for the README: the version the author plays on (2.1.316) unless
  task 1 shows an older one works. It changes one line.
