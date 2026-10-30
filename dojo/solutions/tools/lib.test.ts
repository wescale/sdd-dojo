import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  citedPaths,
  citesFile,
  isValidationCommand,
  needsYourCall,
  parseFrontmatter,
  parseReview,
  parseSpecDelta,
  parseTasks,
  scenarioVerdict,
  unmergedScenarios,
} from "./lib";
import { checkFactory, checkPlan, npmTestProblem, outOfScope, reviewChecks, type Check } from "./check-states";

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => readFileSync(join(here, "fixtures/change", name), "utf8");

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

describe("parseFrontmatter", () => {
  it("reads flat key/value pairs and strips quotes", () => {
    const fm = parseFrontmatter('---\nname: ref-plan\ndescription: "Plan a ticket"\nmodel: opus\n---\n# Body\n');
    expect(fm?.data).toEqual({ name: "ref-plan", description: "Plan a ticket", model: "opus" });
    expect(fm?.body).toBe("# Body\n");
  });

  it("returns null without a leading block", () => {
    expect(parseFrontmatter("# Title\n---\nname: x\n---\n")).toBeNull();
  });
});

describe("needsYourCall", () => {
  it("extracts OPEN and DECIDED items from the section only", () => {
    const result = needsYourCall(fixture("proposal.md"));
    expect(result.found).toBe(true);
    expect(result.items).toEqual([
      { status: "DECIDED", text: "Matching is case-insensitive: the ticket's examples mix cases." },
      { status: "OPEN", text: "Should an empty query return every widget or a 400?" },
      { status: "OPEN", text: "Do we keep the old `q` parameter during a transition?" },
    ]);
  });

  it("reports a missing section", () => {
    expect(needsYourCall("# Proposal\n\n## Why\n").found).toBe(false);
  });

  it("reads misspelt markers as markers and reports unmarked bullets", () => {
    const result = needsYourCall("## Needs your call\n- OPEN: Should 404 win?\n- [Open] Exact match?\n- Keep `q`?\n  - a sub-point\n");
    expect(result.items.map((i) => i.status)).toEqual(["OPEN", "OPEN"]);
    expect(result.unmarked).toEqual(["- Keep `q`?"]);
  });
});

describe("parseSpecDelta", () => {
  it("reads the domain and counts WHEN/THEN lines per scenario", () => {
    expect(parseSpecDelta(fixture("spec-delta.md"))).toEqual({
      domain: "widgets",
      scenarios: [
        {
          title: "Search by name",
          whens: 1,
          thens: 1,
          steps: ["- WHEN a client sends `GET /widgets?name=bolt`", "- THEN the response lists the widgets whose name contains `bolt`"],
        },
        {
          title: "Unknown widget",
          whens: 1,
          thens: 2,
          steps: [
            "- WHEN a client asks for a widget that does not exist",
            "- AND nothing matches",
            "- THEN the response is a 404",
            "- THEN the body uses the usual error format",
          ],
        },
        { title: "Missing THEN", whens: 1, thens: 0, steps: ["- WHEN something happens"] },
      ],
    });
  });

  it("accepts a bold domain line and returns null without one", () => {
    expect(parseSpecDelta("**Domain:** `deploy-registry`\n").domain).toBe("deploy-registry");
    expect(parseSpecDelta("### Scenario: x\n").domain).toBeNull();
  });
});

describe("parseTasks", () => {
  it("lists checkboxes with their state and trailing command", () => {
    const tasks = parseTasks(fixture("tasks.md"));
    expect(tasks.map((t) => [t.checked, t.command])).toEqual([
      [true, "npm test"],
      [false, "npx vitest run tests/widgets.test.ts"],
      [false, null],
      [true, "git diff --exit-code"],
    ]);
    expect(tasks[0].line).toBe(3);
  });

  it("does not take a trailing path for a validation command", () => {
    expect(parseTasks("- [x] Edit `src/routes/ghost.ts`").map((t) => t.command)).toEqual([null]);
    expect(citedPaths("- [x] Edit `src/routes/ghost.ts`").map((p) => p.path)).toEqual(["src/routes/ghost.ts"]);
  });
});

describe("citedPaths", () => {
  it("keeps file paths, skips routes, globs and the trailing command", () => {
    expect(citedPaths(fixture("tasks.md"))).toEqual([
      { path: "src/lib/search.ts", task: 1, createdHere: true },
      { path: "src/routes/widgets.ts", task: 1, createdHere: false },
      { path: "tests/widgets.test.ts", task: 2, createdHere: false },
      { path: ".sdd/changes/t9-widget-search/notes.md", task: 4, createdHere: true },
    ]);
  });

  it("only counts a path as created when a creating verb governs it", () => {
    const created = (line: string) => citedPaths(line).map((p) => [p.path, p.createdHere]);
    expect(created("- [ ] Add a check to `src/routes/ghost.ts`. `npm test`")).toEqual([["src/routes/ghost.ts", false]]);
    expect(created("- [ ] Create `src/lib/x.ts` and its test in `tests/x.test.ts`. `npm test`")).toEqual([
      ["src/lib/x.ts", true],
      ["tests/x.test.ts", true],
    ]);
  });

  it("counts a test file run by the task's own command as created", () => {
    const line = "- [ ] Create `src/lib/limit.ts`. Test it in `tests/limit.test.ts`. `npx vitest run tests/limit.test.ts`";
    expect(citedPaths(line).map((p) => [p.path, p.createdHere])).toEqual([
      ["src/lib/limit.ts", true],
      ["tests/limit.test.ts", true],
    ]);
    expect(citedPaths("- [ ] Extend `tests/ghost.test.ts`. `npx vitest run tests/ghost.test.ts`")[0].createdHere).toBe(false);
  });

  it("skips MIME types, prose with slashes and member access", () => {
    expect(citedPaths("- [ ] Send `application/json`, `and/or` `req.query`. `npm test`")).toEqual([]);
  });
});

describe("parseReview", () => {
  const passes = parseReview(fixture("review.md"));

  it("splits passes and collects labelled findings", () => {
    expect(passes.map((p) => p.n)).toEqual([1, 2]);
    expect(passes[0].findings.map((f) => f.label)).toEqual(["CRIT", "IMPT", "IMPT"]);
    expect(passes[1].findings).toEqual([]);
  });

  it("finds the verdict of each scenario title in table or list form", () => {
    expect(scenarioVerdict(passes[0].body, "Search by name")).toBe("OK");
    expect(scenarioVerdict(passes[0].body, "Unknown widget")).toBe("KO");
    expect(scenarioVerdict(passes[1].body, "Unknown widget")).toBe("OK");
    expect(scenarioVerdict(passes[1].body, "Missing THEN")).toBeNull();
  });

  it("tells whether a finding cites a file", () => {
    expect(passes[0].findings.map((f) => citesFile(f.text))).toEqual([true, true, false]);
    expect(citesFile("Fails on Node.js 20")).toBe(false);
    expect(citesFile("see package.json:12")).toBe(true);
  });

  it("records a No findings. line and unlabelled findings", () => {
    expect(passes[1].saysNone).toBe(true);
    const [pass] = parseReview("## Pass 1\n| A | OK |\n### Findings\n- CRIT: none-existing envs return 500\n- naming\n");
    expect(pass.findings).toEqual([]);
    expect(pass.saysNone).toBe(false);
    expect(pass.unlabelled).toEqual(["- CRIT: none-existing envs return 500", "- naming"]);
  });

  it("matches the title exactly and reads the verdict from its own cell", () => {
    const title = "Unknown environment returns 404";
    expect(scenarioVerdict(`| ${title} for qa | OK |`, title)).toBeNull();
    expect(scenarioVerdict("| Limit bounds | expected 200 OK, got 400 |", "Limit bounds")).toBeNull();
    expect(scenarioVerdict("- [IMPT] src/a.ts:1 — Limit bounds looks OK", "Limit bounds")).toBeNull();
    expect(scenarioVerdict("| Limit bounds | **KO** |", "Limit bounds")).toBe("KO");
  });
});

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
// input below was wrongly accepted, or a valid one wrongly rejected, before the fix.
describe("review round 2 regressions", () => {
  describe("task boxes", () => {
    it("counts a box other than [ ]/[x] as an unticked, malformed task", () => {
      const tasks = parseTasks("- [-] Run the full suite. `npm test`\n+ [ ] Run it again. `npm test`\n1. [x] Done. `npm test`");
      expect(tasks.map((t) => [t.checked, t.wellFormed])).toEqual([
        [false, false],
        [false, false],
        [true, false],
      ]);
    });
  });

  describe("cited paths", () => {
    const paths = (line: string) => citedPaths(line).map((p) => p.path);

    it("finds unbackticked, ./-prefixed, .mts and line-referenced paths", () => {
      expect(paths("- [ ] Edit src/lib/phantom.ts. `npm test`")).toEqual(["src/lib/phantom.ts"]);
      expect(paths("- [ ] Edit `./src/routes/ghost.ts`. `npm test`")).toEqual(["src/routes/ghost.ts"]);
      expect(paths("- [ ] Edit `src/lib/ghost.mts`. `npm test`")).toEqual(["src/lib/ghost.mts"]);
      expect(paths("- [ ] See `src/a.ts:1,2` and `src/b.ts#L3`. `npm test`")).toEqual(["src/a.ts", "src/b.ts"]);
    });

    it("needs a folder, so a bare `res.json` is not a path", () => {
      expect(paths("- [ ] Return `res.json` and update `README.md`. `npm test`")).toEqual([]);
    });

    it("is not fooled by `new`, `write` or a negated create", () => {
      const created = (line: string) => citedPaths(line).map((p) => p.createdHere);
      expect(created("- [ ] Extend `tests/ghost.test.ts` with the new cases. `npx vitest run tests/ghost.test.ts`")).toEqual([false]);
      expect(created("- [ ] Write a regression test covering `src/routes/ghost.ts`. `npm test`")).toEqual([false]);
      expect(created("- [ ] Do not create `src/lib/ghost.ts`. `npm test`")).toEqual([false]);
      expect(created("- [ ] Add a new check in `src/routes/ghost.ts`. `npm test`")).toEqual([false]);
    });

    it("counts the test of a created file as created, whatever the command", () => {
      const line = "- [ ] Create `src/lib/x.ts` with the parser. Test it in `tests/x.test.ts`. `npm test`";
      expect(citedPaths(line).map((p) => [p.path, p.createdHere])).toEqual([
        ["src/lib/x.ts", true],
        ["tests/x.test.ts", true],
      ]);
    });
  });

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

  describe("reviews", () => {
    const titles = ["A"];
    const exists = () => true;
    const pass = (n: number, body: string) => `## Pass ${n}\n\n| Scenario | Verdict |\n|---|---|\n${body}`;
    const crit = "| A | KO |\n\n### Findings\n- [CRIT] src/a.ts:1 — wrong — right\n";
    const clean = "| A | OK |\n\n### Findings\nNo findings.\n";

    it("requires an archived change to end on a clean pass", () => {
      const text = [pass(1, crit), pass(2, crit), pass(3, crit)].join("\n");
      expect(find(reviewChecks(text, titles, "t3", { archived: true, exists }), "t3:loop-end")?.ok).toBe(false);
      expect(find(reviewChecks(text, titles, "t1", { archived: false, exists }), "t1:loop-end")?.ok).toBe(true);
    });

    it("lets an earlier pass miss a scenario its findings led to, but not the last pass", () => {
      const asked = "| A | OK |\n\n### Findings\n- [IMPT] src/a.ts:1 — B is not specified — add scenario B\n";
      const both = ["A", "B"];
      const added = [pass(1, asked), pass(2, "| A | OK |\n| B | OK |\n\n### Findings\nNo findings.\n")].join("\n");
      expect(find(reviewChecks(added, both, "t3", { archived: true, exists }), "t3:pass-1")?.ok).toBe(true);
      // Without findings nothing could have added B, and the last pass must judge every scenario.
      const silent = [pass(1, clean), pass(2, "| A | OK |\n| B | OK |\n\n### Findings\nNo findings.\n")].join("\n");
      expect(find(reviewChecks(silent, both, "t3", { archived: true, exists }), "t3:pass-1")?.ok).toBe(false);
      const lastMisses = [pass(1, asked), pass(2, clean)].join("\n");
      expect(find(reviewChecks(lastMisses, both, "t3", { archived: true, exists }), "t3:pass-1")?.ok).toBe(false);
      expect(find(reviewChecks(lastMisses, both, "t3", { archived: true, exists }), "t3:pass-2")?.ok).toBe(false);
    });

    it("fails a [CRIT] next to all-OK verdicts", () => {
      const text = pass(1, "| A | OK |\n\n### Findings\n- [CRIT] src/a.ts:1 — wrong — right\n");
      expect(find(reviewChecks(text, titles, "t1", { archived: false, exists }), "t1:pass-1")?.ok).toBe(false);
      expect(find(reviewChecks(pass(1, clean), titles, "t1", { archived: false, exists }), "t1:pass-1")?.ok).toBe(true);
    });

    it("reads numbered findings, so they contradict No findings.", () => {
      const [parsed] = parseReview("## Pass 1\n| A | OK |\n### Findings\n1. [CRIT] src/a.ts:1 — bad\n2. naming\nNo findings.\n");
      expect(parsed.findings.map((f) => f.label)).toEqual(["CRIT"]);
      expect(parsed.unlabelled).toEqual(["2. naming"]);
      const text = pass(1, "| A | OK |\n\n### Findings\n1. [IMPT] src/a.ts:1 — bad\nNo findings.\n");
      expect(find(reviewChecks(text, titles, "t1", { archived: false, exists }), "t1:pass-1")?.ok).toBe(false);
    });

    it("accepts verdicts with notes, emoji, reasons and decorated titles", () => {
      expect(scenarioVerdict("| A | OK | covered by tests/a.test.ts |", "A")).toBe("OK");
      expect(scenarioVerdict("| A | KO (missing test) |", "A")).toBe("KO");
      expect(scenarioVerdict("| A | ✅ OK |", "A")).toBe("OK");
      expect(scenarioVerdict("- **A**: OK", "A")).toBe("OK");
      expect(scenarioVerdict("- `A` — KO", "A")).toBe("KO");
      expect(scenarioVerdict("1. A: OK", "A")).toBe("OK");
    });

    it("requires a finding's file to exist", () => {
      const has = (path: string) => path === "src/a.ts";
      expect(citesFile("ratio 1.5/2.0 is off", has)).toBe(false);
      expect(citesFile("`src/ghost.ts:3` is wrong", has)).toBe(false);
      expect(citesFile("`./src/a.ts:3` is wrong", has)).toBe(true);
    });
  });

  describe("needs your call", () => {
    it("reports a paragraph or a lone indented bullet as unmarked", () => {
      expect(needsYourCall("## Needs your call\nShould 404 win over 400?\n").unmarked).toEqual(["Should 404 win over 400?"]);
      expect(needsYourCall("## Needs your call\n  - Should 404 win?\n").unmarked).toEqual(["- Should 404 win?"]);
    });

    it("keeps an indented continuation of an item", () => {
      const call = needsYourCall("## Needs your call\n- [DECIDED] 404 first — ticket line 3.\n  It matches the 404 rule.\n\n- [OPEN] Keep `q`?\n");
      expect(call.unmarked).toEqual([]);
      expect(call.items.map((i) => i.status)).toEqual(["DECIDED", "OPEN"]);
    });
  });

  describe("validation commands", () => {
    it("rejects commands that validate nothing", () => {
      for (const command of ["git add -A", "node -e 0", "npm --version", "rg foo", "git status --short"]) {
        expect(isValidationCommand(command), command).toBe(false);
      }
    });

    it("accepts env prefixes, cd and the usual tools", () => {
      for (const command of ["CI=1 npm test", "cd x && npm test", "npm run lint", "npx tsc --noEmit", "node --test", "make check", "git diff --exit-code"]) {
        expect(isValidationCommand(command), command).toBe(true);
      }
    });
  });

  describe("spec merge", () => {
    it("compares the WHEN/THEN lines, not only the titles", () => {
      const delta = parseSpecDelta("Domain: x\n\n### Scenario: A\n- WHEN a client calls\n- THEN it gets 200\n");
      expect(unmergedScenarios(delta, "# x\n\n### Scenario: A\nSource: T1\n- WHEN a client calls\n- THEN it gets 200\n")).toEqual([]);
      expect(unmergedScenarios(delta, "# x\n\n### Scenario: A\n- WHEN placeholder\n- THEN placeholder\n")).toEqual(["A"]);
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
      const auto = readFileSync(join(solutions, "skills/ref-auto/SKILL.md"), "utf8");
      const checks = factory({ "skills/ref-auto/SKILL.md": `${auto}\nDispatch the agent named reviewer (subagent_type: reviewer).\n` });
      expect(find(checks, "prefix:skills/ref-auto/SKILL.md")?.msg).toContain("reviewer agent/skill (no ref- prefix)");
    });

    it("fails a step-1 plan that hints at the blindspot pass or says what step 5 does not", () => {
      const plan = readFileSync(join(solutions, "skills/ref-plan/SKILL.md"), "utf8");
      const hinted = factory({ "skills/ref-plan/SKILL.md": `${plan}\nGrep the whole repository, scripts and docs included, for every field you rename.\n` });
      expect(find(hinted, "step1-plan:no-blindspot")?.ok).toBe(false);
      expect(find(hinted, "step1-plan:subset-of-step-5")?.ok).toBe(false);
    });

    it("matches Catalog words between letters and digits only", () => {
      const auto = readFileSync(join(solutions, "skills/ref-auto/SKILL.md"), "utf8");
      expect(find(factory({ "skills/ref-auto/SKILL.md": `${auto}\nSee pre-release-notes.\n` }), "generic:skills/ref-auto/SKILL.md")?.ok).toBe(false);
      expect(find(factory({ "skills/ref-auto/SKILL.md": `${auto}\nNo time limits.\n` }), "generic:skills/ref-auto/SKILL.md")?.ok).toBe(true);
    });
  });
});
