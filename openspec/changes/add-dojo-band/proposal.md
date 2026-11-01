# Proposal

## Why

The dojo's UI depends on the model relaying each screen: `/dojo` runs the tool, prints the screen in
a code block, then asks the menu with `AskUserQuestion` (design §5.1, §5.3). On CLI 2.1.316 the
model skipped the screen every time in the author's play-through (three attempts, three fixes, no
screen; see `feedback/step-1.md`). The statusline and any mod band are also hidden while an
`AskUserQuestion` dialog is open. A UI that the model may or may not draw is not usable for a
2-hour workshop.

A Claude Code mod can draw a band above the prompt directly from the tool's output, with buttons,
an input field and tabs. A spike proved it in a real terminal (2026-10-31): the band stays visible
while the model works, its buttons respond then, a button can run `/dojo` (`$.command.run`), and
`$.ui.copy` copies a multi-line prompt. This change moves the dojo's screens and menus into that
band, and keeps the model for what needs it: gates (agent + judge), questions and the tutor.

## What Changes

- **New mod `dojo-band`**, shipped in `dojo/.claude/skills/dojo-band/` and loaded with the dojo
  session. It draws a band above the prompt, layout « cadre titré » (mockups:
  https://claude.ai/artifact/TG994fq23nj5GEhhNVjxns):
  - the step title in the frame;
  - three tabs: 🧭 Déroulement (what to do now, or the result just obtained), 📖 Brief (goal,
    contract, prompt to paste), 📊 Progression (no Progression button);
  - the menu as buttons with hotkeys, an input field where a value is asked (the prefix);
  - a fixed last line: prefix, belt, step, stars, achievements.
  The band's height follows its content (about 6 to 14 rows); screens are written to fit about 12.
- **The dojo tool writes a panel**: every `tools/dojo.ts` command also writes
  `.dojo/panel.json`, the band's whole content, built from the progress file and the step files.
  Panels are short summaries; the long texts (big picture, how it works, the step 1 brief) are
  presented live by the facilitator.
- **Buttons run actions without the model** where the action is deterministic (setup, hint,
  advance, improve, progress, rescue plan and apply, back): the mod runs the tool and redraws.
  Gate and compare still go through `/dojo` because they dispatch agents.
- **📋 Copier le prompt** copies the step's prompt with `$.ui.copy`. As a fallback, a 📋 Prompt view
  shows it in the band to select by hand. The tool also writes it to `.dojo/prompts/step-N.txt`,
  for Unix terminals where the copy fails or silently does nothing.
- **BREAKING (conductor):** `AskUserQuestion` leaves the dojo. `/dojo` with no argument refreshes the
  band and says one line; `/dojo gate` and `/dojo compare` run the agent flows. Free questions are
  typed in the prompt; the conductor's rules (solution policy, tutor for file questions) move to
  `dojo/CLAUDE.md` so they apply without `/dojo`.
- **Terminal only.** `$.process` is CLI only, so the Claude desktop app is not supported in this
  change (to be tried later); the README says so and names the minimum CLI version.
- **Design doc** §5.1–5.3 updated to the band (menus as buttons, questions in the prompt).
- The author's play-through of steps 0 and 1, moved here from `add-step-1-plan`, happens on the
  band.

## Capabilities

### New Capabilities
- `dojo-band`: the band above the prompt: layout, tabs, status line, buttons and hotkeys, the input
  field, the copy button and its fallback, how it gets its content and when it redraws, and how
  it is loaded.

### Modified Capabilities
- `dojo-conductor`: menus become band buttons instead of `AskUserQuestion`; screens come from the
  panel the tool writes instead of text the model prints; questions are typed in the prompt and
  the band stays as it was; the conductor's rules apply without `/dojo`; the session loads the
  mod.
- `dojo-setup`: the welcome, prefix, plan and result screens are band panels; the prefix is typed in
  the band's input field; the big picture and how-it-works screens become short panels (the long
  version is presented live).

## Impact

- New: `dojo/.claude/skills/dojo-band/` (manifest, hooks module, types, tests), `dojo/CLAUDE.md`,
  `tools/panel.ts` and its tests.
- Changed: `tools/dojo.ts` (panel and prompt files on every command, a `panel` command),
  `tools/screens.ts` (each screen also yields a panel), `tools/gallery.ts` (panel review file),
  `.claude/skills/dojo/SKILL.md` (much shorter), `.claude/hooks/session-start.mjs`, README,
  `feedback/step-1.md`, design doc §5.1–5.3.
- Unchanged: gates, scoring, rescue, evals, step and rubric files. The existing screen text and
  `§MENU` format stay for the gallery and the tests until the band has replaced them in play.
- Requires a Claude Code CLI with mods (≥ 2.1.314) and a terminal at least 80 columns wide.
