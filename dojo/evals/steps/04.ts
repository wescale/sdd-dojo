// Eval input for step 4, Archive (D6 of add-step-4-archive): the participant starts from step 3
// rescued, frozen as `dojo: review T1`, and archives T1. The rescued `ev-plan` already reads
// `.sdd/specs/`: `prepare` strips it, so ⭐⭐⭐ needs the ⭐⭐⭐ text. One golden round, no variant.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { walk } from "../../gates/lib/files";
import type { StepEvals } from "../lib";

const archived = (sandbox: string) => {
  const name = readdirSync(join(sandbox, ".sdd/archive")).find((n) => /^\d{4}-\d{2}-\d{2}-t1-/.test(n))!;
  return { name, rel: `.sdd/archive/${name}`, slug: name.replace(/^\d{4}-\d{2}-\d{2}-/, "") };
};
const edit = (file: string, change: (text: string) => string) => {
  const before = readFileSync(file, "utf8");
  const after = change(before);
  if (after === before) throw new Error(`mutation changed nothing in ${file}`);
  writeFileSync(file, after);
};
const git = (sandbox: string, ...args: string[]) =>
  spawnSync("git", ["-c", "user.name=eval", "-c", "user.email=eval@dojo.local", ...args], { cwd: sandbox, encoding: "utf8" });
/** Commits a mutation, so only the check it targets fails (and not `clean`). */
const committed = (apply: (sandbox: string, prefix: string) => void) => (sandbox: string, prefix: string) => {
  apply(sandbox, prefix);
  git(sandbox, "add", "-A");
  git(sandbox, "commit", "-q", "-m", "eval: mutation");
};

/** Every line of the plan skill that mentions `.sdd/specs`, removed. */
function stripSpecs(sandbox: string): void {
  const dir = join(sandbox, ".claude/skills/ev-plan");
  if (!existsSync(dir)) throw new Error("the rescued base has no ev-plan skill");
  for (const file of walk(dir)) {
    const text = readFileSync(file, "utf8");
    writeFileSync(file, text.split("\n").filter((l) => !l.includes(".sdd/specs")).join("\n"));
  }
}

export const evals: StepEvals = {
  base: { rescued: 3 },
  // The archive runs no code: neither the gate nor the skill needs node_modules.
  ticket: "T1",
  prepare: stripSpecs,
  // The contract may already fold the delta into a spec (Opus knows OpenSpec): ⭐ or ⭐⭐ (D5).
  expect: { contract: [1, 2], improve: [2], pasted: [3] },
  ownRule: "Le skill refuse d'archiver tant qu'une case de `tasks.md` n'est pas cochée, et liste les tâches restantes.",
  broken: [
    {
      name: "skill without description",
      expect: "skill",
      apply: (s, prefix) => edit(join(s, `.claude/skills/${prefix}-archive/SKILL.md`), (t) => t.replace(/^description:.*\n/m, "")),
    },
    {
      name: "folder copied, not moved",
      expect: "left",
      apply: committed((s) => cpSync(join(s, archived(s).rel), join(s, ".sdd/changes", archived(s).slug), { recursive: true })),
    },
    { name: "no date in the name", expect: "archived", apply: committed((s) => git(s, "mv", archived(s).rel, `.sdd/archive/${archived(s).slug}`)) },
    { name: "slug changed", expect: "archived", apply: committed((s) => git(s, "mv", archived(s).rel, ".sdd/archive/2026-11-04-t1-deploys")) },
    { name: "spec-delta.md removed", expect: "archived", apply: committed((s) => rmSync(join(s, archived(s).rel, "spec-delta.md"))) },
    {
      name: "moved with mv, not committed",
      expect: "committed",
      apply: (s) => {
        const { rel, slug } = archived(s);
        git(s, "reset", "-q", "--hard", "HEAD~1"); // back to dojo: review T1
        spawnSync("mkdir", ["-p", ".sdd/archive"], { cwd: s });
        spawnSync("mv", [`.sdd/changes/${slug}`, rel], { cwd: s });
      },
    },
    { name: "a tracked file edited, not committed", expect: "clean", apply: (s) => edit(join(s, "package.json"), (t) => `${t}\n`) },
  ],
  positive: [{ name: "notes.md removed from the archive", apply: committed((s) => rmSync(join(s, archived(s).rel, "notes.md"))) }],
};
