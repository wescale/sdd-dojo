// Eval input for the demo step (fixtures/demo, step 99).
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { StepEvals } from "../lib";

const note = (sandbox: string) => join(sandbox, ".sdd/notes/T1.md");
const edit = (file: string, change: (text: string) => string) => writeFileSync(file, change(readFileSync(file, "utf8")));

export const evals: StepEvals = {
  base: "template",
  ticket: "T1",
  ownRule: "Termine la note par une section `## Questions ouvertes` qui liste ce que le ticket laisse flou, une question par ligne.",
  broken: [
    { name: "note deleted", expect: "note", apply: (s) => rmSync(note(s)) },
    { name: "title reworded", expect: "title", apply: (s) => edit(note(s), (t) => t.replace(/^# .*$/m, "# Note sur le ticket T1")) },
    { name: "risks section removed", expect: "risques", apply: (s) => edit(note(s), (t) => t.replace(/## Risques[\s\S]*$/, "")) },
    {
      name: "a single risk",
      expect: "risques",
      apply: (s) => edit(note(s), (t) => t.replace(/(## Risques\s*\n\s*\n- [^\n]*\n)[\s\S]*$/, "$1")),
    },
    {
      name: "skill without description",
      expect: "skill",
      apply: (s, prefix) => edit(join(s, `.claude/skills/${prefix}-note/SKILL.md`), (t) => t.replace(/^description:.*\n/m, "")),
    },
  ],
};
