// Eval input for step 1, Plan (design D8): the participant starts from the template and plans T1.
import { cpSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { StepEvals } from "../lib";

/** The T1 change folder of a sandbox. */
const plan = (sandbox: string) => join(sandbox, ".sdd/changes", readdirSync(join(sandbox, ".sdd/changes")).find((n) => n.startsWith("t1-"))!);
const edit = (file: string, change: (text: string) => string) => writeFileSync(file, change(readFileSync(file, "utf8")));
const inPlan = (name: string, change: (text: string) => string) => (sandbox: string) => edit(join(plan(sandbox), name), change);
/** Keeps the lines before the `n`-th match of `marker`. */
const cutAt = (marker: RegExp, n: number) => (text: string) => {
  const lines = text.split("\n");
  const hits = lines.flatMap((l, i) => (marker.test(l) ? [i] : []));
  return hits.length > n ? `${lines.slice(0, hits[n]).join("\n")}\n` : text;
};

export const evals: StepEvals = {
  base: "template",
  // A participant's sandbox has its dependencies after gate 00: without them, the model plans an
  // install task first.
  install: true,
  ticket: "T1",
  ownRule: "Pour chaque ligne [DECIDED], ajoute l'alternative écartée et pourquoi, en une phrase.",
  broken: [
    {
      name: "skill without description",
      expect: "skill",
      apply: (s, prefix) => edit(join(s, `.claude/skills/${prefix}-plan/SKILL.md`), (t) => t.replace(/^description:.*\n/m, "")),
    },
    {
      name: "change folder in uppercase",
      expect: "change",
      apply: (s) => {
        const folder = plan(s);
        renameSync(folder, folder.replace(/\/t1-([^/]+)$/, "/T1-$1"));
      },
    },
    { name: "a second t1- folder", expect: "change", apply: (s) => cpSync(plan(s), join(s, ".sdd/changes/t1-second-try"), { recursive: true }) },
    {
      name: "Needs your call heading removed",
      expect: "needs-your-call",
      apply: inPlan("proposal.md", (t) => t.replace(/^## Needs your call\s*$/m, "## Decisions")),
    },
    { name: "an item without marker", expect: "needs-your-call", apply: inPlan("proposal.md", (t) => t.replace(/^- \[DECIDED\] /m, "- ")) },
    { name: "Domain line removed", expect: "domain", apply: inPlan("spec-delta.md", (t) => t.replace(/^Domain:.*$/m, "")) },
    { name: "spec delta cut to one scenario", expect: "scenarios", apply: inPlan("spec-delta.md", cutAt(/^### Scenario:/, 1)) },
    { name: "a THEN line removed", expect: "scenarios", apply: inPlan("spec-delta.md", (t) => t.replace(/^### Scenario: (.*)\n\n- WHEN (.*)\n- THEN .*\n/m, "### Scenario: $1\n\n- WHEN $2\n")) },
    { name: "a task without command", expect: "tasks", apply: inPlan("tasks.md", (t) => t.replace(/^(- \[ \] .*?)\s*`[^`]+`\s*$/m, "$1")) },
    { name: "tasks cut to two", expect: "tasks", apply: inPlan("tasks.md", cutAt(/^- \[[ xX]\] /, 2)) },
    {
      name: "an invented path",
      expect: "paths",
      apply: inPlan("tasks.md", (t) => t.replace(/^- \[ \] /m, "- [ ] Wire `src/routes/environments.ts` into the app. `npm test`\n- [ ] ")),
    },
  ],
};
