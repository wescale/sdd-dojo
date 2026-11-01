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

## The four eval kinds

| Kind | What runs | Expected |
|---|---|---|
| `participant` | For each level, a fresh sandbox; `claude -p` builds the skill from the brief's seed prompt plus the level's additions; a second `claude -p` runs `/<p>-<skill> <ticket>`; then `dojo-gate` (via `claude -p --agent dojo-gate`) and the same `record-gate` scoring as the conductor | the level's expected stars (below) |
| `judge` | The contract-level sandbox gated three times | the same stars each time |
| `variant` | One level's skill copied into a fresh base sandbox that the step's `mutate` changed (then committed), run on the ticket, then the step's `check` | the check returns no problem |
| `broken` | The step's reference (the base, then the step rescued) checked unbroken, then each mutation on its own copy, with the gate runner only | unbroken PASS, each mutation FAIL on its named check |

Levels, each pasting exactly what a participant reads, under « Mes ajouts : »:

| Level | Additions | Expected by default |
|---|---|---|
| `seed` | none: the « Mes ajouts » line is removed | FAIL |
| `contract` | the band Brief (`## Bandeau` → `### Brief`): its goal line and contract lines, verbatim | ⭐ or ⭐⭐ (never ⭐⭐⭐: a copied brief earns no touch) |
| `improve` | the Brief, then the `## Améliorer` → `### ⭐⭐` text. Only for a step with `## Améliorer` | ⭐⭐ |
| `pasted` | the Brief, the `### ⭐⭐` and `### ⭐⭐⭐` texts, and no rule of the participant's own. Only for a step with `## Améliorer` | ⭐⭐ (the touch must come from the participant) |
| `own` | the Brief, the `### ⭐⭐` and `### ⭐⭐⭐` texts when the step has them, then the step's `ownRule` | ⭐⭐⭐ |

A step narrows a level with `expect` (from step 2, the contract level must score exactly ⭐: a
pasted Brief earns no more). Every build prompt
ends with: use skill-creator if available, otherwise write the skill directly, ask no questions,
do not run the skill, and write the skill folder to `skill-draft/<p>-<skill>/`. Headless sessions
may not write under `.claude/` (allow rules do not lift that protection), so the harness then
moves the draft into `.claude/skills/`, as skill-creator would have written it in an interactive
session. The table says which path each build took (skill-creator or direct). The simulated participant's
prefix is `ev`.

The judge reads the build sessions as the participant's sessions (add-session-evidence): the
`claude -p` runs keep their session files under the temp sandbox's folder in `~/.claude/projects/`,
and the harness gives `dojo-gate` the skill name and `since` = the time the sandbox was made. The
`detail` column of each participant row says what the extract found (`sessions: N`, or
`no session: <reason>` when the judge fell back to the skill alone). Best-effort checks:
`DOJO_SESSIONS=off` turns the extract off, and `DOJO_EVAL_DENY_SESSIONS=1` denies the judge its
`sessions` command; the gate and the judge must still answer. `--levels own` builds that level only, e.g.
`DOJO_SESSIONS=off npm run evals -- --step 2 --only participants --levels own`.

Sandboxes live in the system temp folder (`dojo-eval-*`), never inside the repo, so the authoring
`.claude/` and `openspec/` cannot reach them. Each one is a template copy with its own git repo,
then the rescue of `base`, then `npm ci` when `install` is set, and for a step with `freeze: true`
the `dojo: plan <ticket>` commit, made by the same code as the dojo (`tools/checkpoint.ts`).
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
  ownRule: "…",                // the own level's rule: in neither the seed nor the contract
  expect: { contract: [1] },   // optional: narrows a level's expected stars (0 = FAIL)
  variants: [                  // optional: a level's skill on a mutated base, then a check
    { name: "open-item", level: "improve", mutate: (sandbox) => { /* … */ }, check: (sandbox, base) => null },
  ],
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
  to a model, or the gate is stricter than the contract says. Above its expected stars: the model
  adds the ⭐⭐ points by itself; make the rubric's questions stricter.
- `improve` below ⭐⭐: the Améliorer text is unclear to a model, or the rubric asks for more.
- `pasted` at ⭐⭐⭐: the judge took a rule skill-creator added (or the ⭐⭐⭐ text) for a touch. Check
  that the row says `sessions: N`, then the `dojo-gate` text and the rubric's session paragraph.
- `variant` fails: the log `variant-<name>-run.jsonl` shows what the skill did.
- `own` below ⭐⭐⭐: check `judge.touch` in the gate log. Either the rubric's « Touche perso » is
  too narrow, or the own rule did not reach the skill.
- `judge` disagrees: make the rubric's questions more yes/no, with quoted evidence.
- `broken` passes a mutation: the gate misses that break.
