# Eval harness (authors)

Shows, before the author plays a step, that its brief, gate and judge behave as intended (design
§14, spec dojo-evals). It needs a local, logged-in `claude` CLI for every kind except `broken`,
and it runs real Opus sessions.

```bash
cd dojo
npm run evals -- --step <n> [--content <root>] [--only participants|judge|broken]
npm run evals -- --step 99 --content fixtures/demo --only broken    # no model, a few seconds
npm run evals -- --step 99 --content fixtures/demo                  # everything, ~10 min
```

It prints a table and writes `evals/reports/<step>-<timestamp>.json` (gitignored), with every
`claude` session's output under `evals/reports/logs/<step>-<timestamp>/`. It exits 1 when any
expectation fails, 2 on a usage error.

## The three eval kinds

| Kind | What runs | Expected |
|---|---|---|
| `participant` | For each level, a fresh sandbox; `claude -p` builds the skill from the brief's seed prompt plus the level's additions; a second `claude -p` runs `/<p>-<skill> <ticket>`; then `dojo-gate` (via `claude -p --agent dojo-gate`) and the same `record-gate` scoring as the conductor | `seed`: FAIL · `contract`: ⭐ or ⭐⭐, never ⭐⭐⭐ (a copied brief earns no touch) · `own`: ⭐⭐⭐ |
| `judge` | The contract-level sandbox gated three times | the same stars each time |
| `broken` | The step's reference (the base, then the step rescued) checked unbroken, then each mutation on its own copy, with the gate runner only | unbroken PASS, each mutation FAIL on its named check |

Levels: `seed` is the brief's prompt with the « Mes ajouts » line removed; `contract` lists the
step's contract lines under « Mes ajouts : »; `own` adds the step's `ownRule`. Every build prompt
ends with: use skill-creator if available, otherwise write the skill directly, ask no questions,
do not run the skill, and write the skill folder to `skill-draft/<p>-<skill>/`. Headless sessions
may not write under `.claude/` (allow rules do not lift that protection), so the harness then
moves the draft into `.claude/skills/`, as skill-creator would have written it in an interactive
session. The table says which path each build took (skill-creator or direct). The simulated participant's
prefix is `ev`.

Sandboxes live in the system temp folder (`dojo-eval-*`), never inside the repo, so the authoring
`.claude/` and `openspec/` cannot reach them. Each one is a template copy with its own git repo.
They are kept after the run so you can inspect them: the report gives their paths.

## Per-step input

`evals/steps/NN.ts` exports `evals: StepEvals` (`evals/lib.ts`). The harness itself does not
change when a step is added.

```ts
import type { StepEvals } from "../lib";

export const evals: StepEvals = {
  base: "template",            // or { rescued: 1 }: the template with steps 1..1 rescued
  install: false,              // true: npm ci in each sandbox (needed when the gate runs the tests)
  ticket: "T1",                // what the skill runs on
  ownRule: "…",                // the third level's own rule: in neither the seed nor the contract
  broken: [
    // applied to a copy of the reference; the gate must then fail the check `expect`
    { name: "note deleted", expect: "note", apply: (sandbox, prefix) => rmSync(join(sandbox, ".sdd/notes/T1.md")) },
  ],
};
```

The step file must name its skill (`skill:` in the frontmatter) for the participant evals.

## Reading a red report

- `seed` passes: the seed prompt gives the contract away. Trim the seed or sharpen the contract.
- `contract` fails: read the build log, then the run log. Either the contract lines are unclear
  to a model, or the gate is stricter than the contract says.
- `own` below ⭐⭐⭐: check `judge.touch` in the gate log. Either the rubric's « Touche perso » is
  too narrow, or the own rule did not reach the skill.
- `judge` disagrees: make the rubric's questions more yes/no, with quoted evidence.
- `broken` passes a mutation: the gate misses that break.
