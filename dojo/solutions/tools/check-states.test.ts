import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkFactory, checkPlan, npmTestProblem, outOfScope, reviewChecks, type Check } from "./check-states";

const here = dirname(fileURLToPath(import.meta.url));

/** Writes `files` (path → content) under a new temp dir and returns it. */
function tree(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "lib-test-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

const find = (checks: Check[], id: string) => checks.find((c) => c.id === id);

describe("checkFactory", () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), "fixtures/factory");
  const checks = checkFactory(root);
  const byId = (id: string) => checks.find((c) => c.id === id);

  it("reports a dangling ref- reference", () => {
    const prefix = byId("prefix:skills/ref-plan/SKILL.md");
    expect(prefix?.ok).toBe(false);
    expect(prefix?.msg).toContain("ref-ghost");
    expect(prefix?.msg).not.toContain("ref-reviewer");
    expect(byId("prefix:agents/ref-reviewer.md")?.ok).toBe(true);
  });

  it("reports a model other than opus", () => {
    expect(byId("frontmatter:agents/ref-reviewer.md")?.msg).toContain('model is "sonnet"');
    expect(byId("frontmatter:skills/ref-plan/SKILL.md")?.ok).toBe(true);
  });

  it("reports missing manifest steps", () => {
    expect(byId("manifest:step-1")?.ok).toBe(false);
  });

  it("reports a component named without the prefix", () => {
    expect(byId("prefix:agents/ref-reviewer.md")?.ok).toBe(true);
    const plan = byId("prefix:skills/ref-plan/SKILL.md");
    expect(plan?.msg).toContain(".claude/…/helper (no ref- prefix)");
  });

  it("matches Catalog words as whole words", () => {
    expect(byId("generic:skills/ref-plan/SKILL.md")?.msg).toBe("mentions deployedAt");
    expect(byId("generic:agents/ref-reviewer.md")?.ok).toBe(true);
  });
});

// Regressions from review round 2 (openspec/changes/add-reference-factory/review-2.md): each
// input below was wrongly accepted, or a valid one wrongly rejected, before the fix. The parser
// regressions are in gates/lib/parsers.test.ts.
describe("review round 2 regressions", () => {

  describe("checkPlan paths", () => {
    const plan = (tasks: string) => ({
      ".sdd/changes/t1-x/proposal.md": "# T1\n\n## Needs your call\n- [DECIDED] Nothing open: clear ticket.\n",
      ".sdd/changes/t1-x/spec-delta.md": "Domain: x\n\n### Scenario: A\n- WHEN a\n- THEN b\n\n### Scenario: B\n- WHEN c\n- THEN d\n",
      ".sdd/changes/t1-x/tasks.md": tasks,
    });
    const base = tree({ "src/routes/deploys.ts": "" });
    const paths = (files: Record<string, string>) => {
      const sandbox = tree({ "src/routes/deploys.ts": "", ...files });
      return find(checkPlan(sandbox, join(sandbox, ".sdd/changes/t1-x"), "t1", { requireNoOpen: true, base }), "t1:paths");
    };
    const rest = "- [x] Edit `src/routes/deploys.ts`. `npm test`\n- [x] Run the full suite. `npm test`\n";

    it("fails a ticked task whose created file is absent", () => {
      expect(paths(plan(`- [x] Create \`src/lib/never-written.ts\`. \`npm test\`\n${rest}`))?.ok).toBe(false);
      expect(paths({ ...plan(`- [x] Create \`src/lib/limit.ts\`. \`npm test\`\n${rest}`), "src/lib/limit.ts": "" })?.ok).toBe(true);
    });

    it("checks a path the plan does not create against the tree it started from", () => {
      // The implementation added the file, but the plan cited it as if it already existed.
      expect(paths({ ...plan(`- [x] Extend \`src/lib/ghost.ts\`. \`npm test\`\n${rest}`), "src/lib/ghost.ts": "" })?.ok).toBe(false);
    });
  });

  // The review rules themselves are tested in gates/lib/review.test.ts; here, only the ids and messages.
  describe("reviews", () => {
    const titles = ["A"];
    const exists = () => true;
    const pass = (n: number, body: string) => `## Pass ${n}\n\n| Scenario | Verdict |\n|---|---|\n${body}`;
    const crit = "| A | KO |\n\n### Findings\n- [CRIT] src/a.ts:1 — wrong — right\n";
    const clean = "| A | OK |\n\n### Findings\nNo findings.\n";

    it("formats the shared findings with the checker's ids", () => {
      const checks = reviewChecks([pass(1, crit), pass(2, clean)].join("\n"), titles, "t1", { archived: false, exists });
      expect(checks.map((c) => [c.id, c.ok, c.msg])).toEqual([
        ["t1:passes", true, "2 pass block(s)"],
        ["t1:pass-1", true, "1 verdict(s), 1 finding(s)"],
        ["t1:pass-2", true, "1 verdict(s), 0 finding(s)"],
        ["t1:loop-end", true, "pass 2 is clean"],
      ]);
    });

    it("keeps the bound of 3 passes and the loop-end rule", () => {
      const four = [pass(1, crit), pass(2, crit), pass(3, crit), pass(4, clean)].join("\n");
      expect(find(reviewChecks(four, titles, "t1", { archived: false, exists }), "t1:passes")?.ok).toBe(false);
      const three = [pass(1, crit), pass(2, crit), pass(3, crit)].join("\n");
      expect(find(reviewChecks(three, titles, "t1-archived", { archived: true, exists }), "t1-archived:loop-end")?.msg).toBe("stopped after pass 3 with 1 finding(s), 1 KO, yet archived");
      expect(find(reviewChecks(pass(1, crit), titles, "t1", { archived: false, exists }), "t1:loop-end")?.msg).toBe("pass 1 has 1 finding(s) and 1 KO, but the loop stopped");
      const unnumbered = [pass(2, clean), pass(3, clean)].join("\n");
      expect(find(reviewChecks(unnumbered, titles, "t1", { archived: false, exists }), "t1:passes")?.msg).toBe("2 pass block(s), numbered 2, 3");
    });
  });

  describe("npm test", () => {
    it("does not count skipped tests or a changed test script as green", () => {
      expect(npmTestProblem("30 passed | 27 skipped (57)", "vitest run", "vitest run")).toMatch(/skipped/);
      expect(npmTestProblem("30 passed (30)", "vitest run tests/limit.test.ts", "vitest run")).toMatch(/test script/);
      expect(npmTestProblem("30 passed (30)", "vitest run", "vitest run")).toBeNull();
    });
  });

  describe(".sdd/ scope of plan and archive steps", () => {
    it("lets step 5 touch only the T2 change folder", () => {
      expect(outOfScope(5, [".sdd/changes/t2-x/proposal.md", ".sdd/specs/deploys/spec.md"], null)).toEqual([".sdd/specs/deploys/spec.md"]);
    });

    it("lets step 4 move T1 and write its domain spec only", () => {
      const changed = [
        ".sdd/archive/2026-10-21-t1-x/tasks.md",
        ".sdd/changes/t1-x/tasks.md",
        ".sdd/specs/deploys/spec.md",
        ".sdd/specs/other/spec.md",
        "src/app.ts",
      ];
      expect(outOfScope(4, changed, "deploys")).toEqual([".sdd/specs/other/spec.md", "src/app.ts"]);
    });
  });

  describe("factory", () => {
    const solutions = join(here, "..");
    /** A copy of the real factory with some files replaced. */
    const factory = (files: Record<string, string>) => {
      const root = tree({});
      for (const dir of ["skills", "agents", "overrides", "manifest.json"]) cpSync(join(solutions, dir), join(root, dir), { recursive: true });
      for (const [path, content] of Object.entries(files)) writeFileSync(join(root, path), content);
      return checkFactory(root);
    };
    const manifest = JSON.parse(readFileSync(join(solutions, "manifest.json"), "utf8"));
    const withSteps = (steps: Record<string, unknown>) => ({
      "manifest.json": JSON.stringify({ steps: { ...manifest.steps, ...steps } }),
    });

    it("passes on the real factory", () => {
      expect(factory({}).filter((c) => !c.ok)).toEqual([]);
    });

    it("fails a component installed under another name", () => {
      const checks = factory(withSteps({ 3: { ...manifest.steps[3], components: [{ from: "skills/ref-implement", to: ".claude/skills/ref-review" }, manifest.steps[3].components[1]] } }));
      expect(find(checks, "manifest:step-3")?.msg).toContain("names disagree");
    });

    it("fails a step 5 without the override, and a step 1 with the blindspot pass", () => {
      const step5 = factory(withSteps({ 5: { ...manifest.steps[5], components: [manifest.steps[5].components[0]] } }));
      expect(find(step5, "manifest:step-5")?.msg).toContain("overrides/step-5/skills/ref-plan");
      const step1 = factory(withSteps({ 1: { ...manifest.steps[1], components: manifest.steps[5].components } }));
      expect(find(step1, "manifest:step-1")?.ok).toBe(false);
    });

    it("fails a component named through subagent_type or `named`", () => {
      const review = readFileSync(join(solutions, "skills/ref-review/SKILL.md"), "utf8");
      const checks = factory({ "skills/ref-review/SKILL.md": `${review}\nDispatch the agent named reviewer (subagent_type: reviewer).\n` });
      expect(find(checks, "prefix:skills/ref-review/SKILL.md")?.msg).toContain("reviewer agent/skill (no ref- prefix)");
    });

    it("fails a step-1 plan that hints at the blindspot pass or says what step 5 does not", () => {
      const plan = readFileSync(join(solutions, "skills/ref-plan/SKILL.md"), "utf8");
      const hinted = factory({ "skills/ref-plan/SKILL.md": `${plan}\nGrep the whole repository, scripts and docs included, for every field you rename.\n` });
      expect(find(hinted, "step1-plan:no-blindspot")?.ok).toBe(false);
      expect(find(hinted, "step1-plan:subset-of-step-5")?.ok).toBe(false);
    });

    it("matches Catalog words between letters and digits only", () => {
      const review = readFileSync(join(solutions, "skills/ref-review/SKILL.md"), "utf8");
      expect(find(factory({ "skills/ref-review/SKILL.md": `${review}\nSee pre-release-notes.\n` }), "generic:skills/ref-review/SKILL.md")?.ok).toBe(false);
      expect(find(factory({ "skills/ref-review/SKILL.md": `${review}\nNo time limits.\n` }), "generic:skills/ref-review/SKILL.md")?.ok).toBe(true);
    });
  });
});
