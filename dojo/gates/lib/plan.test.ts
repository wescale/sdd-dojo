import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { planFindings, planOk } from "./plan";

const here = dirname(fileURLToPath(import.meta.url));

/** A sandbox holding the fixture change folder at `.sdd/changes/t9-widget-search/`, plus `files`. */
function sandbox(files: Record<string, string> = {}): { root: string; folder: string } {
  const root = mkdtempSync(join(tmpdir(), "plan-test-"));
  const folder = join(root, ".sdd/changes/t9-widget-search");
  cpSync(join(here, "fixtures/change"), folder, { recursive: true });
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return { root, folder };
}

const withProposal = (callBody: string) => {
  const s = sandbox();
  writeFileSync(join(s.folder, "proposal.md"), `# P\n\n## Needs your call\n${callBody}\n## Out of scope\n\nnothing\n`);
  return planFindings(s.root, s.folder, { base: s.root });
};

describe("planFindings on the fixture change", () => {
  const { root, folder } = sandbox({ "src/routes/widgets.ts": "", "tests/widgets.test.ts": "" });
  const f = planFindings(root, folder, { base: root });

  it("reads every file", () => {
    expect(f.missing).toEqual([]);
    expect(f.needsYourCall).toMatchObject({ found: true, empty: false, unmarked: [], nothingToDecide: null });
    expect(f.needsYourCall!.items.map((i) => i.status)).toEqual(["DECIDED", "OPEN", "OPEN"]);
    expect(f.domain).toBe("widgets");
    expect(f.scenarios).toMatchObject({ count: 3, incomplete: ["Missing THEN"], duplicates: [] });
  });

  it("reports the task without a command and the paths", () => {
    expect(f.tasks!.count).toBe(4);
    expect(f.tasks!.withoutCommand.map((t) => t.line)).toEqual([5]);
    expect(f.tasks!.malformed).toEqual([]);
    // `src/lib/search.ts` is created by a ticked task that never wrote it; README.md is not a path.
    expect(f.paths).toMatchObject({ invented: [], notCreated: ["src/lib/search.ts"] });
    expect(planOk.tasks(f)).toBe(false);
    expect(planOk.paths(f)).toBe(false);
  });

  it("reports missing files and nothing else", () => {
    const s = sandbox();
    rmSync(join(s.folder, "tasks.md"));
    expect(planFindings(s.root, s.folder, { base: s.root })).toEqual({
      missing: ["tasks.md"],
      needsYourCall: null,
      domain: null,
      scenarios: null,
      tasks: null,
      paths: null,
    });
  });

  it("reports an invented path against the base tree", () => {
    const s = sandbox({ "src/routes/widgets.ts": "" });
    writeFileSync(join(s.folder, "tasks.md"), "- [ ] Extend `src/routes/ghost.ts`. `npm test`\n");
    expect(planFindings(s.root, s.folder, { base: s.root }).paths!.invented).toEqual(["src/routes/ghost.ts"]);
  });
});

describe("Needs your call", () => {
  it("accepts a lone line as « nothing to decide »", () => {
    const f = withProposal("\nNothing to decide: the ticket fixes every rule.\n");
    expect(f.needsYourCall).toMatchObject({ unmarked: [], nothingToDecide: "Nothing to decide: the ticket fixes every rule." });
    expect(planOk.needsYourCall(f)).toBe(true);
  });

  it("reports an unmarked item next to marked ones", () => {
    const f = withProposal("\n- [DECIDED] 404 first.\n- Should the limit be 50?\n");
    expect(f.needsYourCall).toMatchObject({ unmarked: ["- Should the limit be 50?"], nothingToDecide: null });
    expect(planOk.needsYourCall(f)).toBe(false);
  });

  it("does not take two unmarked lines for « nothing to decide »", () => {
    const f = withProposal("\nNothing to decide.\nShould the limit be 50?\n");
    expect(f.needsYourCall!.unmarked).toHaveLength(2);
    expect(planOk.needsYourCall(f)).toBe(false);
  });

  it("fails an empty section and a missing heading", () => {
    expect(withProposal("\n").needsYourCall).toMatchObject({ found: true, empty: true });
    expect(planOk.needsYourCall(withProposal("\n"))).toBe(false);
    const s = sandbox();
    writeFileSync(join(s.folder, "proposal.md"), "# P\n\n## Why\n\nx\n");
    const f = planFindings(s.root, s.folder, { base: s.root });
    expect(f.needsYourCall!.found).toBe(false);
    expect(planOk.needsYourCall(f)).toBe(false);
  });
});
