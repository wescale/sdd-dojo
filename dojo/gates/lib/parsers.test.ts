import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { walk } from "./files";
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
} from "./parsers";

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => readFileSync(join(here, "fixtures/change", name), "utf8");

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

    it("reads French creating verbs, and their negation", () => {
      const created = (line: string) => citedPaths(line).map((p) => [p.path, p.createdHere]);
      expect(created("- [ ] 3. Créer `src/lib/limit.ts` exportant `parseLimit` — valider : `npx tsc --noEmit`")).toEqual([["src/lib/limit.ts", true]]);
      expect(created("- [ ] Crée `tests/env.test.ts` avec les cas. `npm test`")).toEqual([["tests/env.test.ts", true]]);
      expect(created("- [ ] Ne pas créer `src/lib/x.ts`, étendre `src/app.ts`. `npm test`")).toEqual([["src/lib/x.ts", false], ["src/app.ts", false]]);
      expect(created("- [ ] Recréer rien : modifier `src/app.ts`. `npm test`")).toEqual([["src/app.ts", false]]);
    });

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
});

describe("walk", () => {
  it("never enters .mine/, where rescue keeps the participant's files", () => {
    const root = mkdtempSync(join(tmpdir(), "walk-test-"));
    for (const path of [".mine/step-1/.sdd/changes/t1-x/tasks.md", ".sdd/changes/t1-y/tasks.md", ".git/HEAD"]) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), "");
    }
    expect(walk(root, [".git"]).map((p) => relative(root, p))).toEqual([".sdd/changes/t1-y/tasks.md"]);
  });
});
