# Proposal

## Why

Step 5 is signed off and is the last checked step (design §5.5, §7). The design keeps one more
row, ★ Bonus: retro, decided on 2026-11-06 when the boss was dropped: a retro skill that turns the
corrections from one sandbox session into changes to the participant's `<p>-*` skills. It is how
a factory keeps improving after the workshop, which is the closing message of the end screen
(« Ton usine est à toi : continue de l'améliorer »). It draws on the author's `perso-retro` and
on Matt Pocock's `retro` skill (mattpocock/skills, `skills/engineering/retro`). The boss material
(`ref-auto`, T3, its acceptance suite, `states/step-6`, « ★ le boss » on the setup screens) is
still in the repo, so a participant sees a T3 ticket and a boss line that lead nowhere.

## What Changes

- **Bonus step, Retro** (`dojo/steps/06-retro.md`, `bonus: true`, belt ★, skill `retro`, no
  ticket): French Objectif, Prompt (seed), À faire, three Indices and `## Bandeau`. It is an
  **idea to try, not a test**: no Contrat, no gate, no rubric, no judge, no stars, no rescue, no
  evals, no reference skill.
- **Bonus steps in the dojo tool** (author's choice, 2026-11-07): after ➡️ at step 5 the band
  shows the bonus brief. Its only buttons are 🏁 Terminer le parcours (to the end screen),
  🤔 Indice and 📜 Consigne; no ✅ Vérifier and no 🛟. A bonus step is never counted in
  « étape N/M », never changes the belt (🟤 stays the last), never counts for 🥋 Ceinture noire or
  🧘 Sans filet, and does not appear on the end screen's score card. `/dojo gate` refuses it.
- **Step file format**: a step with `bonus: true` may omit `## Contrat` and the `### Brief`
  contract lines; it then has no « Ce que le gate vérifiera » block.
- **Boss removed** (**BREAKING** for the reference material, not for any participant flow):
  `solutions/skills/ref-auto/`, `solutions/notes/step-6.md`, `solutions/states/step-6/`, the
  manifest's step 6 entry, step 6 in `build-states.ts` and `check-states.ts`,
  `sandbox-template/backlog/T3.md` and the `backlog/T3.md` copies in `states/step-1…5`, the T3
  acceptance suite and `reference/t3.patch` with their self-test cases.
- **Setup texts**: « ★ le boss enchaîne tout (T3) » becomes the retro bonus; the app-and-tickets
  panel lists T1 and T2 only. `solutions/notes/step-4.md` drops « (voir le boss, T3) ».
- **Docs**: the design doc (§1, §2, §4, §6, §7, §13, §14), `dojo/tools/README.md` and
  `dojo/solutions/README.md` lose the boss and describe the bonus step.
- **Author material**: `feedback/bonus-retro.md` (how to reach the bonus, what to try) and the
  bonus panels in `.dojo/panels-step-6.txt`.

Out of scope: the facilitator kit (`add-facilitator-kit`), any change to steps 1–5's checks, a
reference `ref-retro`, reading past sessions from `~/.claude/projects/` (the sandbox guard blocks
reads outside the sandbox; the seed retro works on the current session).

## Capabilities

### New Capabilities

- `dojo-step-retro`: the bonus step's content (brief, seed prompt, loop, hints, band texts) and
  what it promises: unchecked, unscored, no reference.

### Modified Capabilities

- `dojo-conductor`: *Step file format* (a bonus step may omit Contrat and the band contract)
  and *End of available steps* (a bonus step ends with 🏁 Terminer le parcours, no gate).
- `dojo-progress`: *Belts* and *Data-driven achievements* ignore bonus steps.
- `dojo-setup`: *App and tickets panel* lists T1 and T2 only.
- `catalog-backlog`: two tickets; *T3 relies on established conventions* is removed.
- `ticket-acceptance`: a T1 suite only; *T3 coverage* is removed, the self-test covers T1.
- `rescue-snapshots`: snapshots for steps 1 to 5; *Boss state* is removed.
- `reference-factory`: no `ref-auto`; the two *Auto pipeline* requirements are removed; the
  manifest covers steps 1–5.

## Impact

- New: `dojo/steps/06-retro.md`, `feedback/bonus-retro.md`.
- Changed: `dojo/tools/content.ts`, `screens.ts`, `panel.ts`, `scoring.ts`, `dojo.ts` (bonus step
  handling) and their tests; `dojo/steps/00-setup.md`; `dojo/solutions/manifest.json`,
  `notes/step-4.md`, `tools/build-states.ts`, `tools/check-states.ts` (+ test),
  `states/build-log.json`; `dojo/gates/acceptance/` (README, selftest);
  the design doc; `dojo/tools/README.md`, `dojo/solutions/README.md`.
- Deleted: `solutions/skills/ref-auto/`, `solutions/notes/step-6.md`, `solutions/states/step-6/`,
  `sandbox-template/backlog/T3.md`, `states/step-{1..5}/backlog/T3.md`,
  `gates/acceptance/t3.acceptance.test.ts`, `gates/acceptance/reference/t3.patch`.
- No state rebuild: removing T3 deletes one untouched file per state; the checker decides (§14).
- No evals and no judge run: nothing in the bonus is checked.
