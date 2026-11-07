# Design

## Context

See proposal.md for why. Today `dojo/facilitator/` does not exist. Design §3 lists the six intro
slides, §2 the agenda and the wrap-up, §11 the planned facilitator material (Excalidraw deck,
notes, dry-run checklist), §14 a « final full run » described as part of the §11 dry-run.

The Claude slides deck is a claude.ai Artifact made from the Slides type (read 2026-11-07). Its
content is the deck's own files: `project/deck.json` (title, slide order, sections, typefaces,
design system record) and `project/slides/<id>.html`, one `<section>` per slide on a 1920×1080
canvas with inline styles from a closed subset. Speaker notes are plain text in one `<aside>`,
at most 4,000 characters, readable by anyone who opens the deck. The deck is published with the
Artifact tool from a local folder (`root`), and is private until its owner shares it. The type
uses the account's default design system when one is marked default; the author asked for the
WeScale charter instead (D2).

The setup step's long texts (`steps/00-setup.md`: banner, Bienvenue, Vue d'ensemble, Comment ça
marche) are left to the facilitator by spec dojo-setup; the band shows only short versions.

## Goals / Non-Goals

**Goals:**
- A deck the author can present at once and republish from the repo after an edit.
- Notes that fit on one page and that the author can read once before the session.

**Non-Goals:**
- No dry-run, no checklist, no script chaining the existing checks (author, 2026-11-07).
- No slides for the hands-on (the band is the hands-on's screen) or for the live demo.
- No automated check of the deck: it is reviewed by the author on claude.ai.

## Decisions

### D1. Deck source in `dojo/facilitator/slides/`, published as one Artifact

The files live at `dojo/facilitator/slides/project/deck.json` and
`dojo/facilitator/slides/project/slides/<id>.html`, the paths the Slides type expects under its
`root`. The deck is created once (title « SDD Dojo — intro »), then filled by publishing with
`root: dojo/facilitator/slides`; its URL goes into `notes.md`. An edit made on claude.ai is
brought back with a `read` of the changed slide files before the next commit, so git stays the
source.

Alternatives: the deck only on claude.ai (rejected: no diff or review in git, lost if the
artifact is deleted); Excalidraw, as planned in §11 (rejected by the author); Markdown slides
(Marp) in the repo (rejected: the author asked for Claude slides).

### D2. Look: the WeScale 2026 charter

The author gave the charter on 2026-11-07 (Google Slides « DECK DE SLIDE WESCALE 2026 »). The
deck follows it instead of an account design system or a look of its own:

- Typeface: Open Sans only (Google Fonts face), bold for titles.
- Colors: navy `#1A1A2E` (titles, text), secondary text `#4A5568`, brand violet `#6B3FAB`
  (kickers, phase numbers, key words), magenta accent `#7A1F5A` (one emphasis per slide at
  most), card background `#ECE8E0`, dark background `#131332` (cover, quote and last slide), white.
- Per slide: a violet kicker (the part) above a navy bold title, one idea per slide, the
  pagination « NN / 08 » in grey at the bottom right, the template's margins.
- Layouts reused from the charter: cover (dark, white title and subtitle), « workflow N
  phases » (numbered 01–05 cards), « N sections expliquées » (cards with a numbered subject).
- Icons: the Slides type's built-in `<x-icon>` set, drawn in violet, one per card.
- Background: the template's purple dotted-wave image (`ppt/media/image2.png` of the template
  exported as .pptx, 2048×1155), kept as `dojo/facilitator/slides/assets/wescale-background.png`
  and laid full-bleed behind the cover, the quote and the last slide (author, 2026-11-07).
- Voice: the slides address the room as « vous » (author, 2026-11-07); the cover keeps the CFP
  title « SDD : forge ta propre usine agentique en 2h ». The dojo itself keeps « tu ».
- Colors come from the deck template, not from the brand charter PDF (« WESCALE 2026 - CHARTE
  GRAPHIQUE », whose palette is `#002033`, `#004C79`, `#D600AF`, `#EA7600`): the author chose the
  deck template's palette on 2026-11-07.
- Logo: `dojo/facilitator/slides/assets/wescale-logo-white.png`, the official white version
  with the tagline « Augmented Dev & Ops » (`WESCALE_LOGO_2026_WHITE.png`, 2375×738, transparent,
  from the WeScale logo folder on Drive), on the cover and the last slide only. The PDF
  charter's rules hold: an empty protection zone around it as wide as the logo's tallest stroke,
  never stretched or recolored; the version without the tagline only where the tagline would be
  unreadable.

### D3. Slides (French, reviewed by the author on claude.ai, 2026-11-07)

Ids in order: `cover`, `sdd`, `factory`, `thesis`, `anatomy`, `skill-creator`, `how`,
`terminals`. Notes (`<aside>`) give what to say in about one minute; none quotes a reference
solution, a rubric example or a hint. No Unknowns slide (discovered at step 5) and no « the dojo
is a factory » slide (author, 2026-11-07). The review on claude.ai (comment threads, 2026-11-07)
shaped the slides below; the source files are the reference for their exact text and layout.

1. **cover** — background image, logo. « SDD : forge ta propre usine agentique en 2h »,
   subtitle « SDD Dojo · Claude Code ». Notes: the banner and Bienvenue of `00-setup.md` (what
   we build in 1h30, Opus, the judge reads the Terminal 2 sessions).
2. **sdd** — kicker « Pourquoi », title « Le Spec-Driven Development ». Two cards: « Vibe
   coding » (the intent lives in the chat memory and dies at the first `/clear`; no history, no
   traceability, hard to reproduce) and « SDD » (the intent lives in files: plan, spec, tâches,
   revue; the specs are the reference at each step; a fresh session per step, a review against
   the written intent, the specs as the project's documentation). Statement in violet:
   « Derrière OpenSpec ou spec-kit, pas de magie : des skills, des sous-agents et des fichiers
   Markdown. »
3. **factory** — kicker « Ce que vous construisez », title « Votre usine SDD ». T1 → four step
   cards with an icon, a belt-colored dot and the files left on disk: 01 Plan (`proposal.md`,
   `spec-delta.md`, `tasks.md`), 02 Implement (code, tests, commits), 03 Review ⟲ (`review.md`,
   fixes), 04 Archive (`.sdd/specs/`, « rien ne se perd »). Under them, a dashed box
   « ⟲ Amélioration continue » with a « ★ RETRO » card: improving is a permanent loop, not a fifth
   step. Then « Les fichiers sur disque sont le contrat entre les étapes… » and the lead-in
   « Et cette usine, vous la façonnez à votre manière de travailler. » The fresh reviewer is left
   for participants to discover at step 3.
4. **thesis** — background image. « Skills are how I like to work. / Not teaching the agent
   anything new. » in large type, source « — vu dans « Pocock vs Pstack vs Osmani » » under it;
   the notes give the video (Rob Shocks, Switch Dimension, https://youtu.be/sU9MW8Ycq2M).
5. **anatomy** — kicker « Sous le capot », title « L'anatomie d'une usine ». Six numbered cards:
   Skill (une étape, faite à votre façon), Subagent, Références (vos habitudes), Fichier d'état,
   Guardrails (hooks, permissions, gates), Gouvernance (qui valide quoi, et la trace). Statement:
   « Un workflow les enchaîne. Le tout encode la façon de travailler dont vous avez
   l'habitude. »
6. **skill-creator** — kicker « Votre outil », title « skill-creator en 30 secondes ». Three
   cards: 01 Il vous interroge, 02 Il écrit SKILL.md, 03 Vous itérez; then the command
   `/skill-creator` and « Et bien plus : evals, tests sur des cas concrets, benchmark, réglage
   des déclencheurs. » Statement: « Votre travail : savoir ce que vous voulez, et juger le
   résultat. »
7. **how** — kicker « L'atelier », title « DOJO: Comment ça marche ». The `git clone` line with
   the repository URL, the two terminal cards (Terminal 1 Dojo `cd dojo && claude`, Terminal 2
   Travail `cd sandbox && claude`), then the loop as chat bubbles, each under the terminal where
   it happens: 0 clone and `npm ci`, 1 consigne, 4 ✅ Vérifier and 5 ⭐ / 🤔 / 🛟 on the dojo
   side; 2 build with skill-creator and 3 test in a fresh session on the work side. « Opus dans
   les deux terminaux ». No dojo command to learn: the band appears on its own. Notes: Comment
   ça marche of `00-setup.md` (stars, belts, free help, 🛟 for a fixed ⭐, questions in the
   prompt).
8. **terminals** — background image, logo. Title « À vos terminaux » and the author's
   screenshot (`dojo/facilitator/slides/assets/terminals.png`, 3680×2392): the dojo terminal
   with its band at the Plan step next to the work terminal, uploaded as a deck asset.

The slides that §9 and the README rely on to state the Opus requirement are `cover` (notes) and
`how`.

### D4. `notes.md`

One page, French, five headings: **Déroulé** (the §2 table in three lines), **Les slides** (the
deck's link), **Avant la session** (Teams seats and usage limits, a Claude Code version that
shows the band, skill-creator installed, Opus), **Pendant l'atelier** (steps 2 and 3 are the
likely rescue points; 🛟 keeps everyone moving; questions go in the prompt of Terminal 1),
**Clôture** (live demo of the real factory, what they would change for their team, ask for
feedback).

### D5. No dry-run

Design doc: §2 « Intro (Claude slides, §3) »; §4 `facilitator/` = `slides/` (the deck's source)
and `notes.md`; §9 « Reference solutions are produced and validated on Opus » (no dry-run);
§11 describes the deck and the notes only, and says the dry-run was dropped on 2026-11-07;
§13 « dry-run calibrates the step timings » becomes « step timings are estimates, rescue covers
the slow ones », and the CLI-drift risk relies on the setup gate and the README's version;
§14 drops the « Final full run » bullet.

## Risks / Trade-offs

- [Step timings are never measured on a full session] → rescue keeps a slow participant moving,
  and the bonus absorbs the fast ones.
- [The conductor's context over one long, uncleared session is never tested end to end] → each
  step was played by the author on the band; `/dojo` redraws from `progress.json`, not from the
  conversation.
- [The deck drifts from the repo after an edit on claude.ai] → D1: read the changed slides back
  before committing.
- [Speaker notes are readable by anyone with the link] → no solution, rubric example or hint in
  them (spec).
- [The white logo was not previewed on a dark background before the build] → the author sees it
  on the cover at the first review.

## Migration Plan

None: nothing a participant runs changes. The deck is created once and its link written in
`notes.md`.
