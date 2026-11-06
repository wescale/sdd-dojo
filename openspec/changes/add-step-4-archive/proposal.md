# Proposal

## Why

Steps 0 to 3 are playable and signed off. The next step of the factory is the archive (design §7,
§8.2): the participant builds a `<p>-archive` skill that puts the finished T1 change away. The
archive is what closes the knowledge loop the boss relies on (T3 must stay consistent with the
archived T1 spec). This change builds step 4 with its gate, rubric, band panels and a light eval
pass, following §14 and the author's wish (2026-11-04) to keep this step simple and the evals
short.

Since add-step-2-implement, `notes.md` is no longer a blocking check: step 4 must work on a change
folder without it.

## What Changes

- **Step 4, Archive** (`dojo/steps/04-archive.md`): the French brief, contract, seed prompt, ①–⑤
  loop on T1, three hints toward ⭐, the `## Bandeau` section and the `## Améliorer` texts.
- **Star ladder** (author's decisions, 2026-11-04):
  - **⭐, the Brief, checked by gate 04**: the skill `<p>-archive`; the T1 change folder moved to
    `.sdd/archive/<AAAA-MM-JJ>-t1-<slug>/`, nothing left in `.sdd/changes/t1-*`; committed, clean
    tree. The Brief and the hints say nothing about specs.
  - **⭐⭐, the living spec**: the skill folds the scenarios of `spec-delta.md` into
    `.sdd/specs/<domain>/spec.md` (domain from the `Domain:` line) and the file holds the T1
    scenarios. Revealed by the `### ⭐⭐` Améliorer text; a participant who guesses it earns it at
    once.
  - **⭐⭐⭐, the next plan reads it**: the participant's `<p>-plan` skill reads `.sdd/specs/`
    before planning. A participant whose `<p>-plan` already does (e.g. the rescued reference plan)
    gets ⭐⭐⭐ as soon as the spec exists: accepted by the author.
- **`notes.md` is never required**, by the gate, the rubric or the hints.
- **Gate 04** (`gates/04.ts` + tests), deterministic, no `npm test` (the archive does not touch
  code).
- **Rubric 04** (`rubrics/04.md`): `## Qualité` = the spec fold, `## Touche perso` = the plan
  reading the specs, quoted; no session-evidence rule (as at step 3).
- **Freeze and 🔄 Rejouer** at step 4: entering step 4 commits the reviewed state as
  `dojo: review T1` after confirmation; 🔄 Rejouer T1 brings the change folder back to
  `.sdd/changes/` and removes the archive and the spec, keeping the factory.
- **Light evals** (`evals/steps/04.ts`): golden participant runs (seed → FAIL, contract → ⭐ or ⭐⭐,
  improve → ⭐⭐, pasted → ⭐⭐⭐), the model-free broken copies, one round, no judge 3× and no
  variant. The eval harness learns to keep a second skill the simulated participant changed
  (`ev-plan`).
- **Band and gallery**: `screens --step 4` writes `.dojo/panels-step-4.txt`.
- **Author material**: `feedback/step-4.md` (test note, eval table, empty Feedback section).

Out of scope: steps 5–6, the facilitator kit, replacing same-title scenarios in the spec (the
reference does it; the rubric does not ask for it), any new achievement.

## Capabilities

### New Capabilities

- `dojo-step-archive`: step 4 content and checks. The brief, contract, seed, hints, Améliorer
  texts, gate 04, rubric 04, the archive base and replay, and the step's eval input.

### Modified Capabilities

- `dojo-conductor`: *Step file format*: step 4 also has `freeze: true`, with `dojo: review T1`.
- `dojo-evals`: *Simulated participants at three levels*: a level's build may change another skill
  of the factory, which the harness keeps.

## Impact

- New: `dojo/steps/04-archive.md`, `dojo/gates/04.ts` (+ test), `dojo/rubrics/04.md`,
  `dojo/evals/steps/04.ts`, `feedback/step-4.md`.
- Changed: `dojo/evals/run.ts` (other drafted skills), possibly `dojo/tools/panel.ts`,
  `gallery.ts`, `content.ts` (step 4 freeze and replay texts),
  `dojo/solutions/notes/step-4.md` (no `notes.md`, the three stars' habits).
- `states/step-4` is rebuilt only if gate 04 or the checker fails on it (§14).
- Evals: four Opus participants in parallel, one round, about 10 min.
