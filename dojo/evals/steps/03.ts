// Eval input for step 3, Review (D8 of add-step-3-review): the participant starts from step 2
// rescued, with the implemented code frozen as `dojo: implement T1`, and reviews T1.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { walk } from "../../gates/lib/files";
import { parseReview, scenarioVerdict } from "../../gates/lib/parsers";
import type { StepEvals } from "../lib";

const change = (sandbox: string) => join(sandbox, ".sdd/changes", readdirSync(join(sandbox, ".sdd/changes")).find((n) => n.startsWith("t1-"))!);
const review = (sandbox: string) => join(change(sandbox), "review.md");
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
/** The text from `## Pass 2` on (the last pass of the reference review). */
const pass2 = (t: string) => t.indexOf("## Pass 2");
const inPass = (n: 1 | 2, change: (block: string) => string) => (t: string) =>
  n === 1 ? change(t.slice(0, pass2(t))) + t.slice(pass2(t)) : t.slice(0, pass2(t)) + change(t.slice(pass2(t)));

const UNKNOWN_404 = "Unknown environment returns 404";
const KNOWN = new Set(["production", "staging", "dev"]);
/** Test files that request an environment the seed does not have (a case variant does not count). */
const requestsUnknownEnvironment = (sandbox: string) =>
  walk(join(sandbox, "tests")).some((file) =>
    [...readFileSync(file, "utf8").matchAll(/\/environments\/([\w-]+)\/deploys/g)].some((m) => !KNOWN.has(m[1].toLowerCase())),
  );

export const evals: StepEvals = {
  base: { rescued: 2 },
  // The gate runs `npm test` and the acceptance suite, and the skill runs the tests.
  install: true,
  ticket: "T1",
  // A pasted Brief earns ⭐ and no more (the author's challenge rule). The third star is the
  // traceable loop alone, no rule of one's own (author, 2026-11-03): pasting it earns ⭐⭐⭐.
  expect: { contract: [1], pasted: [3] },
  ownRule:
    "Le reviewer vérifie aussi que chaque réponse d'erreur des routes touchées a la forme `{ error: { code, message } }` des routes existantes, et l'écrit dans chaque passe sous `### Forme des erreurs`.",
  variants: [
    {
      // The improve-level review must notice a scenario left without a test, and bring one back.
      name: "defect-found",
      level: "improve",
      mutate: (sandbox) =>
        edit(join(sandbox, "tests/deploys.test.ts"), (t) =>
          t.replace(/\n  it\.each\(\["\/environments\/qa\/deploys"[^]*?\n  \);\n/, "\n"),
        ),
      check: (sandbox) => {
        const file = review(sandbox);
        if (!existsSync(file)) return "no review.md";
        const text = readFileSync(file, "utf8");
        const passes = parseReview(text);
        const reported =
          passes.some((p) => scenarioVerdict(p.body, UNKNOWN_404) === "KO") ||
          passes.some((p) => p.findings.some((f) => /unknown environment|environnement inconnu|\/environments\/qa\b/i.test(f.text)));
        const problems = [
          !reported && `no KO nor finding for « ${UNKNOWN_404} »`,
          !requestsUnknownEnvironment(sandbox) && "no test in tests/ requests an unknown environment",
        ].filter(Boolean);
        return problems.length ? problems.join("; ") : null;
      },
    },
  ],
  broken: [
    {
      name: "skill without description",
      expect: "skill",
      apply: (s, prefix) => edit(join(s, `.claude/skills/${prefix}-review/SKILL.md`), (t) => t.replace(/^description:.*\n/m, "")),
    },
    { name: "a second t1- folder", expect: "change", apply: committed((s) => cpSync(change(s), join(s, ".sdd/changes/t1-second-try"), { recursive: true })) },
    { name: "review.md removed", expect: "review", apply: committed((s) => rmSync(review(s))) },
    {
      name: "pass headings numbered 2, 3",
      expect: "review",
      apply: committed((s) => edit(review(s), (t) => t.replace("## Pass 2", "## Pass 3").replace("## Pass 1", "## Pass 2"))),
    },
    {
      name: "a scenario title dropped from pass 2",
      expect: "review-2",
      apply: committed((s) => edit(review(s), inPass(2, (b) => b.replace(/^\| Unknown environment returns 404 \|.*\n/m, "")))),
    },
    {
      name: "a finding citing a missing file",
      expect: "review-1",
      apply: committed((s) => edit(review(s), inPass(1, (b) => b.replace("### Findings\n", "### Findings\n- [IMPT] src/lib/ghost.ts:3 — nothing there\n")))),
    },
    {
      name: "a finding without a label",
      expect: "review-1",
      apply: committed((s) => edit(review(s), inPass(1, (b) => b.replace("- [IMPT] ", "- ")))),
    },
    {
      name: "neither findings nor No findings.",
      expect: "review-2",
      apply: committed((s) => edit(review(s), inPass(2, (b) => b.replace(/^No findings\.\n?/m, "")))),
    },
    {
      name: "a [CRIT] next to all OK",
      expect: "review-1",
      apply: committed((s) => edit(review(s), inPass(1, (b) => b.replace("- [IMPT] ", "- [CRIT] ")))),
    },
    {
      name: "a failing unit test",
      expect: "npm-test",
      apply: committed((s) => writeFileSync(join(s, "tests/zz-broken.test.ts"), 'import { it, expect } from "vitest";\nit("is broken", () => expect(1).toBe(2));\n')),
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
      name: "work squashed into the freeze commit",
      expect: "committed",
      apply: (s) => {
        git(s, "reset", "-q", "--soft", "HEAD~1");
        git(s, "commit", "-q", "--amend", "-m", "dojo: implement T1");
      },
    },
    { name: "review.md edited and not committed", expect: "clean", apply: (s) => edit(review(s), (t) => `${t}\nOne more line.\n`) },
  ],
  positive: [
    { name: "notes.md removed", apply: committed((s) => rmSync(join(change(s), "notes.md"))) },
    {
      name: "review.md reduced to its last pass, without ## Pass",
      apply: committed((s) => edit(review(s), (t) => `# T1 — review\n${t.slice(pass2(t)).replace(/^## Pass 2\n/, "")}`)),
    },
    {
      name: "no agent file, the skill reviews inline",
      apply: (s, prefix) => {
        rmSync(join(s, ".claude/agents"), { recursive: true, force: true });
        edit(join(s, `.claude/skills/${prefix}-review/SKILL.md`), (t) => t.replaceAll(`${prefix}-reviewer`, "yourself"));
      },
    },
  ],
};
