# Design

## Context

See proposal.md for the motivation. Current state (commit b6fc1b3, add-step-2-implement built
but not archived):

- `steps/00-setup.md` (`kind: setup`) has four long sections (Bienvenue, Installation, Vue
  d'ensemble, Comment ça marche) and a `## Bandeau` with three short subsections (`### Bienvenue`,
  `### Vue d'ensemble`, `### Comment ça marche`). `content.ts` reads them into
  `step.setup.band` through `bandeau(body, titles, problems)`; a missing subsection is a format
  error.
- `screens.ts`: `setupResultScreen` (PASS) → ➡️ Suite `big-picture` → `bigPictureScreen` →
  ➡️ Suite `how-it-works` → `howItWorksScreen` → 🚀 C'est parti `advance` → step 1 brief.
  Each screen returns a text version (gallery, tests) and a panel (`panel.ts`:
  `bigPicturePanel`, `howItWorksPanel`, built with `lines()` from the band text).
- `dojo.ts` `screen big-picture|how-it-works` checks that step 0 passed, stores the name in
  `p.current.screen` and commits; `currentScreen` resumes on it. `progress.ts` `Screen` lists
  the two names. `panel.ts` has a hotkey (`e`) and an `argvOf` case for each.
- Tests that pin the order: `setup-flow.test.ts` (`actions(passed)` is
  `["big-picture", "pause"]`, then `screen big-picture`, `screen how-it-works`),
  `panel.test.ts` (`buttonOf` table of every action, step 0 panels by gallery name, 72-column
  check on every panel), `content.test.ts` (setup sections, `### Vue d'ensemble` missing).
- The gallery (`gallery.ts` `setupGallery`) lists step 0's shots by name; `writeGallery` writes
  `.dojo/screens-step-1.txt` and `.dojo/panels-step-1.txt` (not tracked). The tracked snapshot
  `tools/__snapshots__/screens-demo.txt` covers the demo content, which has no setup step, and
  `dojo-band/hooks/fixtures.ts` holds only the welcome, prefix and brief panels: neither changes.
- The sandbox template has no README. The app description comes from the code (`src/app.ts`,
  `routes/`, `store/seed.json`, `package.json` « Service catalog and deploy registry ») and
  design §6. The tickets are `sandbox-template/backlog/T1.md`–`T3.md`.

## Goals / Non-Goals

**Goals:**
- One short panel that tells the participant what Catalog is and what each ticket asks, and
  says plainly that it can be skipped.
- Nothing on it that helps step 5: no word on `scripts/release-notes.ts`, on consumers of
  `GET /services`, or on any ticket's risk.
- The order change is visible in the tests that already pin step 0's order.

**Non-Goals:**
- Evals on Opus: the panel has no gate and no judge. The author reads it in the gallery.
- A long `##` section for the facilitator, or any change to `### Bienvenue` (the parallel change
  `add-session-evidence` edits it).
- Changing the tickets, the template or the step 1 brief.

## Decisions

### D1. Place: between the big picture and how it works

Order: gate 00 PASS → ➡️ Suite → vue d'ensemble → ➡️ Suite → **l'app et les tickets** →
➡️ Suite → comment ça marche → 🚀 C'est parti → step 1. The big picture says « ton usine
transforme un ticket en changement livré »; this panel then shows the real app and tickets, and
how it works stays last with its 🚀 button unchanged. Only `bigPictureScreen`'s Suite target
changes (`how-it-works` → `app-overview`).

### D2. One text, in `## Bandeau`

The text lives only in `### L'app et les tickets` under `## Bandeau`. There is no matching
long `##` section: `SETUP_SECTIONS` stays as is, so the conductor's « Step file format »
requirement (also modified by add-step-2-implement) is not touched. The screen's text version
is the header plus the band text, as for the other setup screens. `content.ts` adds the title
to the `bandeau(...)` call and stores it as `step.setup.band.appTickets`; a missing or empty
subsection is reported like the others (`## Bandeau has no ### L'app et les tickets`).

### D3. Proposed band text (each line ≤ 70 columns, measured with `columns()`)

```
👀 Il n'est pas indispensable de comprendre l'app en détail :
   tu peux passer cet écran.

📦 Catalog : une petite API Express en TypeScript, le catalogue des
   services et le registre de leurs déploiements (dev → production).

🎫 Les tickets, dans backlog/ de ton sandbox :
   T1  lister les déploiements d'un environnement   étapes 1 à 4
   T2  harmoniser le format de GET /services        étape 5
   T3  l'historique des déploiements d'un service   ★ boss
```

Widths: 61, 28, 67, 68, 46, 64, 59, 58. The ticket subjects are the ticket titles, lowercased.
The step column follows the long Vue d'ensemble, which already tags T1, T2 and T3. T2's line keeps to the title: no « faible
risque » (the ticket says it, the panel must not echo it), no `currentVersion`, no script. The
author may reword it freely within the spec; the content test (D5) guards the forbidden words.

### D4. Screen, action, hotkey, resume

- Screen and action name `app-overview` (identifier in English). `SetupAction` and `Screen`
  gain it; `DESCRIPTIONS["app-overview"]` = « L'app Catalog et les trois tickets du backlog ».
- Menu: `menu("On continue ?", [["➡️ Suite", "how-it-works"], ["☕ Pause", "pause"]])`, as the
  big picture.
- Hotkey `e`, like `big-picture` and `how-it-works`: only one of them is on a panel at a time.
  `argvOf("app-overview")` → `["screen", "app-overview"]`.
- `dojo.ts`: `screen app-overview` joins the step-0 guard (step 0 passed), sets
  `p.current.screen` and commits; `currentScreen` resumes on it; the unknown-screen error lists
  it. The band runs it like the two others, so `register.tsx` needs nothing.
- Panel: `appOverviewPanel(base)` = `make(base, lines(band.appTickets))`, same title and tabs as
  the other setup panels.

### D5. Tests

- `content.test.ts`: the setup fixture gets the subsection; a missing one is reported; the
  setup band lines (all four subsections) are checked ≤ 70 columns (today only phase steps
  are); the app-and-tickets text contains none of `release`, `script`, `risque`,
  `currentVersion`, case-insensitive.
- `panel.test.ts`: `buttonOf` case for `app-overview`; a step 0 test on the shot « l'app et les
  tickets »: first line contains « pas indispensable de comprendre », T1, T2 and T3 lines present,
  buttons `["➡️ Suite", "☕ Pause"]`; the existing 72-column and hotkey checks cover it through
  the gallery.
- `setup-flow.test.ts`: after `screen big-picture`, its actions are
  `["app-overview", "pause"]`; `screen app-overview` gives `["how-it-works", "pause"]`, and
  `state` resumes on `app-overview`.
- Gallery: `setupGallery` adds `shot("l'app et les tickets", appOverviewScreen(steps))` between
  « vue d'ensemble » and « comment ça marche ».

## Risks / Trade-offs

- [One more screen before step 1 costs time in a tight 2h] → the first line says it can be
  skipped; it is one button press.
- [The T2 line, or a later rewording, hints at the landmine] → spec requirement plus a content
  test on forbidden words; the author reads the panel before accepting.
- [Merge with `add-session-evidence`, which edits `### Bienvenue` in the same file] → this
  change only appends a subsection after `### Comment ça marche`; whoever lands second
  rebases a one-hunk conflict at most.
- [Two open changes touch `dojo-setup`] → add-step-2-implement only adds a requirement; this
  change modifies « Big picture before step 1 ». Archive add-step-2-implement first, as its
  status says.
- [A participant already on `how-it-works` when this ships] → unaffected: resume uses the stored
  screen name, and `big-picture` simply gains a new next screen.
