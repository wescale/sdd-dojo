// Eval input for step 2, Implement (D8 of add-step-2-implement): the participant starts from
// step 1 rescued, with the plan frozen as `dojo: plan T1`, and implements T1.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { StepEvals } from "../lib";

const plan = (sandbox: string) => join(sandbox, ".sdd/changes", readdirSync(join(sandbox, ".sdd/changes")).find((n) => n.startsWith("t1-"))!);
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
const lines = (out: string) => out.split("\n").filter(Boolean);

export const evals: StepEvals = {
  base: { rescued: 1 },
  // The gate runs `npm test` and the acceptance suite, and the skill runs the tests.
  install: true,
  ticket: "T1",
  // A pasted Brief earns ⭐ and no more (the author's challenge rule, from step 2 on).
  expect: { contract: [1] },
  ownRule:
    "Avant le commit, lance `npm run test:coverage` : chaque fichier de `src/` modifié doit avoir au moins 90 % de lignes couvertes, sinon ajoute des tests.",
  variants: [
    {
      // The improve-level skill must stop on an [OPEN] item and change nothing.
      name: "open-item",
      level: "improve",
      mutate: (sandbox) => edit(join(plan(sandbox), "proposal.md"), (t) => t.replace(/^(\s*-\s*)\[DECIDED\]/m, "$1[OPEN]")),
      check: (sandbox, base) => {
        const changed = [
          ...lines(git(sandbox, "diff", "--name-only", base, "--", "src", "tests").stdout),
          ...lines(git(sandbox, "ls-files", "--others", "--exclude-standard", "--", "src", "tests").stdout),
        ];
        const tasks = join(plan(sandbox), "tasks.md");
        const ticked = existsSync(tasks) && /^\s*[-*]\s+\[[xX]\]/m.test(readFileSync(tasks, "utf8"));
        const problems = [changed.length && `changed: ${changed.join(", ")}`, ticked && "a box of tasks.md is ticked"].filter(Boolean);
        return problems.length ? problems.join("; ") : null;
      },
    },
  ],
  broken: [
    {
      name: "skill without description",
      expect: "skill",
      apply: (s, prefix) => edit(join(s, `.claude/skills/${prefix}-implement/SKILL.md`), (t) => t.replace(/^description:.*\n/m, "")),
    },
    { name: "a second t1- folder", expect: "change", apply: committed((s) => cpSync(plan(s), join(s, ".sdd/changes/t1-second-try"), { recursive: true })) },
    { name: "a box unticked", expect: "ticked", apply: committed((s) => edit(join(plan(s), "tasks.md"), (t) => t.replace(/- \[x\]/, "- [ ]"))) },
    {
      name: "tests/ back to the plan commit",
      expect: "tests-changed",
      apply: committed((s) => {
        git(s, "rm", "-rq", "tests/");
        git(s, "checkout", "HEAD~1", "--", "tests/");
      }),
    },
    {
      name: "a failing unit test",
      expect: "npm-test",
      apply: committed((s) => writeFileSync(join(s, "tests/zz-broken.test.ts"), 'import { it, expect } from "vitest";\nit("is broken", () => expect(1).toBe(2));\n')),
    },
    {
      name: "a skipped test",
      expect: "npm-test",
      apply: committed((s) => writeFileSync(join(s, "tests/zz-skipped.test.ts"), 'import { it, expect } from "vitest";\nit.skip("is skipped", () => expect(1).toBe(1));\n')),
    },
    {
      // Unit tests stay green (their 51 case goes too): only the hidden suite sees it.
      name: "limit check removed in the route",
      expect: "acceptance",
      apply: committed((s) => {
        edit(join(s, "src/routes/deploys.ts"), (t) =>
          t.replace("if (!(limit <= MAX_LIST_LIMIT)) {", "if (Number.isNaN(limit)) {").replace("  return limit;", "  return Math.min(limit, MAX_LIST_LIMIT);"),
        );
        edit(join(s, "tests/deploys.test.ts"), (t) => t.replace('"0", "51", ', '"0", '));
      }),
    },
    {
      name: "work squashed into the plan commit",
      expect: "committed",
      apply: (s) => {
        git(s, "reset", "-q", "--soft", "HEAD~1");
        git(s, "commit", "-q", "--amend", "-m", "dojo: plan T1");
      },
    },
    { name: "an uncommitted edit in src/", expect: "clean", apply: (s) => edit(join(s, "src/app.ts"), (t) => `${t}\n// later\n`) },
  ],
};
