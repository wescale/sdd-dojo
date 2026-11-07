// Eval input for step 5, Unknowns (D6 of add-step-5-unknowns): the participant starts from step 4
// rescued, whose `ev-plan` is step 1's reference plan (no blind spot), and plans T2. The contract
// level builds nothing: the base's `ev-plan` runs as is (⭐). The improve and pasted levels change
// `ev-plan` with the Améliorer texts. One golden round, no seed nor own level, no variant.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { StepEvals } from "../lib";

/** The T2 change folder of a sandbox. */
const plan = (sandbox: string) => join(sandbox, ".sdd/changes", readdirSync(join(sandbox, ".sdd/changes")).find((n) => n.startsWith("t2-"))!);
const edit = (file: string, change: (text: string) => string) => {
  const before = readFileSync(file, "utf8");
  const after = change(before);
  if (after === before) throw new Error(`mutation changed nothing in ${file}`);
  writeFileSync(file, after);
};
const inPlan = (name: string, change: (text: string) => string) => (sandbox: string) => edit(join(plan(sandbox), name), change);
/** Keeps the lines before the `n`-th match of `marker`. */
const cutAt = (marker: RegExp, n: number) => (text: string) => {
  const lines = text.split("\n");
  const hits = lines.flatMap((l, i) => (marker.test(l) ? [i] : []));
  return hits.length > n ? `${lines.slice(0, hits[n]).join("\n")}\n` : text;
};

export const evals: StepEvals = {
  base: { rescued: 4 },
  // Without node_modules, Opus plans an `npm ci` task first (step 1's finding).
  install: true,
  ticket: "T2",
  // No own level at step 5: ⭐⭐⭐ is the evidence format of the ⭐⭐⭐ text.
  ownRule: "",
  levels: ["contract", "improve", "pasted"],
  runOnly: ["contract"],
  expect: { contract: [1], improve: [2], pasted: [3] },
  broken: [
    {
      name: "skill without description",
      expect: "skill",
      apply: (s, prefix) => edit(join(s, `.claude/skills/${prefix}-plan/SKILL.md`), (t) => t.replace(/^description:.*\n/m, "")),
    },
    { name: "a second t2- folder", expect: "change", apply: (s) => cpSync(plan(s), join(s, ".sdd/changes/t2-second-try"), { recursive: true }) },
    { name: "tasks.md removed", expect: "files", apply: (s) => rmSync(join(plan(s), "tasks.md")) },
    {
      name: "Needs your call heading removed",
      expect: "needs-your-call",
      apply: inPlan("proposal.md", (t) => t.replace(/^## Needs your call\s*$/m, "## Decisions")),
    },
    { name: "Domain line removed", expect: "domain", apply: inPlan("spec-delta.md", (t) => t.replace(/^Domain:.*$/m, "")) },
    { name: "spec delta cut to one scenario", expect: "scenarios", apply: inPlan("spec-delta.md", cutAt(/^### Scenario:/, 1)) },
    { name: "a task without command", expect: "tasks", apply: inPlan("tasks.md", (t) => t.replace(/^(- \[ \] .*?)\s*`[^`]+`\s*$/m, "$1")) },
    {
      name: "an invented path",
      expect: "paths",
      apply: inPlan("tasks.md", (t) => t.replace(/^- \[ \] /m, "- [ ] Wire `src/routes/releases.ts` into the app. `npm test`\n- [ ] ")),
    },
  ],
  positive: [
    {
      name: "release-notes no longer [OPEN]",
      apply: inPlan("proposal.md", (t) => t.replace("- [OPEN] `scripts/release-notes.ts", "- [DECIDED] `scripts/release-notes.ts")),
    },
  ],
};
