# Proposal

## Why

Steps 0 to 2 are playable and signed off. The next step of the factory is the review loop
(design §7, §8.2): the participant builds a `<p>-review` skill that has the T1 change reviewed,
records the review in `review.md` and fixes what it finds. This change builds that step with its
gate, rubric, band panels and evals, following the per-step loop of §14 and the author's
challenge rule (decided 2026-11-01): seed prompt plus pasted Brief earn ⭐ and no more.

Since add-step-2-implement, `notes.md` is no longer a blocking check, so step 3 must work on a
change folder without it.

## What Changes

- **Step 3, Review** (`dojo/steps/03-review.md`): the French brief (objective, contract, seed
  prompt, ①–⑤ loop on T1), three hints toward ⭐, the `## Bandeau` section, and the
  `## Améliorer` texts for ⭐⭐ and ⭐⭐⭐.
- **No planted defect** (author's decision, 2026-11-02): the review judges the participant's code
  as it is. ⭐⭐ and ⭐⭐⭐ are judged on what the skill says, since a clean first review is common.
- **Star ladder, each star on something the previous texts never name** (author's decisions,
  2026-11-02):
  - **⭐, the Brief, checked by gate 03**: the skill `<p>-review`; `review.md` in the T1 change
    folder with a verdict `OK`/`KO` for every `spec-delta.md` scenario, verbatim, and findings
    `[CRIT]`/`[IMPT]` citing `file:line` under `### Findings`, or `No findings.`; `npm test` and
    the hidden T1 suite green after the fixes; everything committed, clean tree. The Brief says
    nothing about passes, an agent or a loop: a participant who loops at once is welcome, and the
    gate accepts one review or several `## Pass <n>` blocks.
  - **⭐⭐, an independent reviewer**: the review is done by a subagent that did not write the code,
    receives only the change folder's path (not the conversation, not the skill's reasoning, not a
    commented diff), and judges without fixing. The ⭐⭐ text explains why it matters.
  - **⭐⭐⭐, your review**: a traceable loop (under each finding, its fix with the file and the
    proving test, or why it is not fixed; then a new review by a fresh reviewer, at most 3 passes;
    the last pass's findings handed to the user unfixed), plus a review criterion of the
    participant's own, asked by them in Terminal 2 and visible in `review.md`.
- **`notes.md` is never required**, by the gate, the rubric or the hints. `ref-reviewer` and
  `ref-review` read or write it only when it exists.
- **Gate 03** (`gates/03.ts` + tests). The review record checks move from
  `solutions/tools/check-states.ts` to a shared `gates/lib/review.ts`, with a mode that reads a
  `review.md` without `## Pass` headings as a single review.
- **Rubric 03** (`rubrics/03.md`): `## Qualité` holds the independent reviewer questions, with
  quotes; `## Touche perso` the traceable loop and the own criterion, with the session-evidence
  rule of rubric 02.
- **Freeze and 🔄 Rejouer, generalized.** Entering step 3 commits the implemented state as
  `dojo: implement T1` after confirmation; 🔄 Rejouer T1 resets `src/`, `tests/` and `.sdd/` to
  it, keeping the factory. Step 2's `dojo: plan T1` is unchanged.
- **Achievement 🔁 Boucle vertueuse**: step 3 passed with at least two passes in `review.md`.
- **No own touch suggested by the dojo.** Terminal 1 (`dojo/CLAUDE.md`) and `dojo-tutor` may
  explain what makes an own touch count, but never propose a concrete rule or criterion: one
  typed back in Terminal 2 would pass the session evidence. Applies to every step.
- **Reference material**: `ref-review`/`ref-reviewer` without a required `notes.md`, the fixes
  traced in `review.md`; the rescue note `solutions/notes/step-3.md` in the new terms.
- **Step 3 evals** (`evals/steps/03.ts`): `seed` → FAIL, `contract` → exactly ⭐, `improve` → ⭐⭐,
  `pasted` → ⭐⭐, `own` → ⭐⭐⭐; a `defect-found` variant (the eval removes the test of one scenario
  before the run: the review must report it and a test must be back); one broken copy of
  `states/step-3` per gate 03 check; positive copies without `notes.md` and without `## Pass`
  headings.
- **Band and gallery**: `screens --step 3` writes `.dojo/panels-step-3.txt`.
- **Author material**: `feedback/step-3.md` (test note, eval table, empty Feedback section).

Out of scope: steps 4–6, the facilitator kit, the « Brief collé = ⭐ » decision for step 2 (a
change of its own).

## Capabilities

### New Capabilities

- `dojo-step-review`: step 3 content and checks. The brief, contract, seed, hints, Améliorer
  texts, gate 03, rubric 03, the review base and replay, the Boucle vertueuse achievement, and the
  step's eval input.

### Modified Capabilities

- `dojo-conductor`: *Step file format*: `freeze: true` commits the sandbox before the brief with a
  subject set per step. *Gate result screen*: the 🔄 Rejouer line applies to every frozen step.
  *Solution policy*: no concrete own rule or criterion suggested.

## Impact

- New: `dojo/steps/03-review.md`, `dojo/gates/03.ts` (+ test), `dojo/gates/lib/review.ts`
  (+ test), `dojo/rubrics/03.md`, `dojo/evals/steps/03.ts`, `feedback/step-3.md`.
- Changed: `dojo/solutions/tools/check-states.ts`, `dojo/gates/lib/parsers.ts`,
  `dojo/gates/lib/implement.ts` (subject per step), `dojo/tools/checkpoint.ts`, `panel.ts`,
  `gallery.ts`, `scoring.ts`, `dojo/achievements.json`, `dojo/CLAUDE.md`,
  `dojo/.claude/agents/dojo-tutor.md`, `solutions/skills/ref-review/SKILL.md`,
  `solutions/agents/ref-reviewer.md`, `solutions/notes/step-3.md`.
- `states/step-3` is rebuilt only if the reference checker fails on it after the change (§14),
  e.g. because `ref-review` now traces fixes under each finding.
- Step 3 evals make real Opus runs; each review run dispatches subagents, a few minutes per level.
  Gate 03 runs `npm test` and the acceptance suite, about 10–20 s.
