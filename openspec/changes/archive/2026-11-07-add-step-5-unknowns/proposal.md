# Proposal

## Why

Steps 0 to 4 are playable and signed off. Step 5 closes the factory loop of the design (§7,
"Improve the factory: unknown unknowns"): the participant uses the factory on a new ticket, T2,
which looks harmless but breaks `scripts/release-notes.ts` in silence, then improves `<p>-plan`
so the next blind spot is caught. The author's direction (2026-11-06): step 5 is **the last
checked step**, and it is checked simply. The boss (`<p>-auto` on T3) is dropped; the bonus
becomes a retro skill, proposed in its own change. The step leans on the article *A field guide
to Claude Fable: finding your unknowns*
(https://claude.com/resources/articles/a-field-guide-to-claude-fable-finding-your-unknowns),
whose "blind spot pass" is exactly the ⭐⭐ move.

## What Changes

- **Step 5, Unknowns** (`dojo/steps/05-unknowns.md`, belt 🟤, ticket T2, skill `plan`): the
  French brief, contract, prompt, ①–⑤ loop, three hints toward ⭐, `## Bandeau` and
  `## Améliorer`. Nothing before `## Améliorer` names `release-notes`, a blind spot or a
  subagent.
- **Star ladder** (author's choice, 2026-11-06):
  - **⭐, the Brief, checked by gate 05**: run the current `/<p>-plan T2` **as is** (nothing to
    build) and get a valid plan: step 1's plan checks, on T2.
  - **⭐⭐, the blind spot pass**: the `### ⭐⭐` text reveals the landmine (`release-notes.ts`
    reads `currentVersion`, no test covers it) and asks for a fresh subagent dispatched by
    `<p>-plan` with one question, « qu'est-ce qui surprendrait quelqu'un qui implémente ce
    changement ? », whose uncovered surprises become `[OPEN]` questions for the ticket author.
    Judged: the plan dispatches the subagent, and T2's proposal asks about `release-notes`.
  - **⭐⭐⭐, evidence**: each blind spot finding carries `path:line`, the symbol, what breaks
    and whether a test covers it. Judged on the quoted instruction.
- **Gate 05** (`gates/05.ts` + tests): gate 01's checks with T2 instead of T1, shared rather than
  copied. No landmine, subagent, commit or clean tree is required for ⭐.
- **Rubric 05** (`rubrics/05.md`): two quality questions and the evidence touch; no
  session-evidence rule (as at steps 3–4).
- **🔍 Chasseur d'angles morts** (`achievements.json`): awarded when gate 05 passes and T2's
  proposal has an `[OPEN]` item naming `release-notes`, whether the first plan already caught it
  or the improved one did. 🥋 Ceinture noire no longer says « boss compris ».
- **No freeze**: T2 is only planned; the participant deletes `.sdd/changes/t2-*/` to replan, as
  at step 1.
- **Evals** (`evals/steps/05.ts`), one golden round: `contract` runs the base's `ev-plan` on T2
  without building anything (⭐), `improve` (⭐⭐), `pasted` (⭐⭐⭐); no seed nor own level, no
  judge 3×, no variant; broken copies of `states/step-5`, one per gate check. The harness learns
  run-only levels, replacing the step's own skill when the base already has it, and drafted
  agent files.
- **Roadmap**: the design doc (§5.5, §7, §8.2) and `openspec/config.yaml` say step 5 is the last
  checked step and the bonus is a retro skill (`add-bonus-retro`), replacing the boss.
- **Author material**: `feedback/step-5.md` and `.dojo/panels-step-5.txt`.

Out of scope: the retro bonus itself and removing the boss material (`ref-auto`, T3,
`states/step-6`, the T3 suite, the setup screen's « ★ le boss ») — all in `add-bonus-retro`;
implementing T2; the facilitator kit.

## Capabilities

### New Capabilities

- `dojo-step-unknowns`: step 5 content and checks: the brief, gate 05, rubric 05, the Améliorer
  reveal, the 🔍 achievement, the replan loop and the step's evals.

### Modified Capabilities

- `dojo-evals`: *Simulated participants at three levels*: a step may run a level without a
  build, and a build may replace the step's own skill that the base already holds and add agent
  files.

## Impact

- New: `dojo/steps/05-unknowns.md`, `dojo/gates/05.ts` (+ test), `dojo/rubrics/05.md`,
  `dojo/evals/steps/05.ts`, `feedback/step-5.md`.
- Changed: `dojo/gates/01.ts` (its checks move to a shared plan gate taking the ticket),
  `dojo/tools/scoring.ts` (landmine fact), `dojo/achievements.json`, `dojo/evals/run.ts` and
  `lib.ts`, `dojo/solutions/notes/step-5.md`, the design doc, `openspec/config.yaml`.
- `states/step-5` is rebuilt only if gate 05 or the checker fails on it (§14).
- Evals: three Opus participants in parallel, one round, about 10 min.
