import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { citesFile, parseReview, scenarioVerdict } from "./parsers";
import { reviewFindings, reviewPasses, type ReviewOptions } from "./review";

const titles = ["A"];
const exists = () => true;
const checker: ReviewOptions = { exists, maxPasses: 3, loopEnd: true };
const pass = (n: number, body: string) => `## Pass ${n}\n\n| Scenario | Verdict |\n|---|---|\n${body}`;
const crit = "| A | KO |\n\n### Findings\n- [CRIT] src/a.ts:1 — wrong — right\n";
const clean = "| A | OK |\n\n### Findings\nNo findings.\n";
const passN = (r: ReturnType<typeof reviewFindings>, n: number) => r.passes.find((p) => p.n === n);

describe("reviewFindings", () => {
  it("requires an archived change to end on a clean pass", () => {
    const text = [pass(1, crit), pass(2, crit), pass(3, crit)].join("\n");
    expect(reviewFindings(text, titles, { ...checker, archived: true }).loopEnd?.ok).toBe(false);
    expect(reviewFindings(text, titles, { ...checker, archived: false }).loopEnd?.ok).toBe(true);
  });

  it("lets an earlier pass miss a scenario its findings led to, but not the last pass", () => {
    const asked = "| A | OK |\n\n### Findings\n- [IMPT] src/a.ts:1 — B is not specified — add scenario B\n";
    const both = ["A", "B"];
    const added = [pass(1, asked), pass(2, "| A | OK |\n| B | OK |\n\n### Findings\nNo findings.\n")].join("\n");
    expect(passN(reviewFindings(added, both, checker), 1)?.ok).toBe(true);
    // Without findings nothing could have added B, and the last pass must judge every scenario.
    const silent = [pass(1, clean), pass(2, "| A | OK |\n| B | OK |\n\n### Findings\nNo findings.\n")].join("\n");
    expect(passN(reviewFindings(silent, both, checker), 1)?.ok).toBe(false);
    const lastMisses = reviewFindings([pass(1, asked), pass(2, clean)].join("\n"), both, checker);
    expect(passN(lastMisses, 1)?.ok).toBe(false);
    expect(passN(lastMisses, 2)?.noVerdict).toEqual(["B"]);
  });

  it("fails a [CRIT] next to all-OK verdicts", () => {
    const text = pass(1, "| A | OK |\n\n### Findings\n- [CRIT] src/a.ts:1 — wrong — right\n");
    expect(passN(reviewFindings(text, titles, checker), 1)?.critAllOk).toBe(true);
    expect(passN(reviewFindings(pass(1, clean), titles, checker), 1)?.ok).toBe(true);
  });

  it("reads numbered findings, so they contradict No findings.", () => {
    const [parsed] = parseReview("## Pass 1\n| A | OK |\n### Findings\n1. [CRIT] src/a.ts:1 — bad\n2. naming\nNo findings.\n");
    expect(parsed.findings.map((f) => f.label)).toEqual(["CRIT"]);
    expect(parsed.unlabelled).toEqual(["2. naming"]);
    const text = pass(1, "| A | OK |\n\n### Findings\n1. [IMPT] src/a.ts:1 — bad\nNo findings.\n");
    expect(passN(reviewFindings(text, titles, checker), 1)?.contradicts).toBe(true);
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

  it("fails a finding citing a notes.md that does not exist", () => {
    const has = (path: string) => path.startsWith("src/");
    const text = pass(1, "| A | OK |\n\n### Findings\n- [IMPT] `.sdd/changes/t1-x/notes.md` — the deviation is not recorded\n");
    const p = passN(reviewFindings(text, titles, { exists: has }), 1);
    expect(p?.ok).toBe(false);
    expect(p?.noFile).toEqual(["`.sdd/changes/t1-x/notes.md` — the devia"]);
  });

  it("reads a review without ## Pass headings as one review", () => {
    const text = "# Review T1\n\n## Verdicts\n\n| Scenario | Verdict |\n|---|---|\n| A | OK |\n\n### Findings\n\nNo findings.\n";
    const r = reviewFindings(text, titles, { exists });
    expect(r.headings).toBe(false);
    expect(r.passesOk).toBe(true);
    expect(r.passes.map((p) => [p.n, p.ok])).toEqual([[1, true]]);
    const found = reviewFindings("| A | KO |\n\n## Findings\n- [CRIT] src/a.ts:1 — bad\n- naming\n", titles, { exists });
    expect(found.passes[0].findings).toBe(1);
    expect(found.passes[0].unlabelled).toEqual(["- naming"]);
    expect(reviewFindings("", titles, { exists }).passesOk).toBe(false);
  });

  it("reads indented lines under a finding as its trace, not as unlabelled findings", () => {
    const text = pass(1, "| A | KO |\n\n### Findings\n- [CRIT] src/a.ts:1 — bad\n  - Fix: src/a.ts — proved by tests/a.test.ts « A »\n  Not fixed: nothing else\n- [IMPT] src/a.ts:2 — weak\n    - Pas corrigé : hors du ticket\n- naming\n");
    const p = passN(reviewFindings(text, titles, checker), 1)!;
    expect(p.findings).toBe(2);
    expect(p.unlabelled).toEqual(["- naming"]);
    const [parsed] = parseReview("## Pass 1\n### Findings\n  - lone indented bullet\n");
    expect(parsed.unlabelled).toEqual(["- lone indented bullet"]);
  });

  it("reads the verdict before the title, a bulleted No findings., and a summary that names CRIT", () => {
    expect(scenarioVerdict("- OK — A", "A")).toBe("OK");
    expect(scenarioVerdict("- **KO**: A", "A")).toBe("KO");
    expect(scenarioVerdict("- OK — A for qa", "A")).toBeNull();
    const text = "## Scenarios\n- OK — A\n\n### Findings\n- No findings.\n\n## Passes\n- Pass 1: 0 findings (0 CRIT, 0 IMPT)\n";
    const r = reviewFindings(text, titles, { exists });
    expect(r.passes[0]).toMatchObject({ ok: true, unlabelled: [], noVerdict: [] });
    expect(parseReview("## Pass 1\n| A | OK |\n- CRIT: src/a.ts:1 bad\n")[0].unlabelled).toEqual(["- CRIT: src/a.ts:1 bad"]);
  });

  it("reads a status bullet after No findings. as no finding", () => {
    const p = passN(reviewFindings(pass(1, "| A | OK |\n\n### Findings\nNo findings.\n\n- Result: clean.\n"), titles, checker), 1)!;
    expect(p).toMatchObject({ ok: true, unlabelled: [] });
    expect(parseReview("## Pass 1\n### Findings\n- naming\nNo findings.\n")[0].unlabelled).toEqual(["- naming"]);
  });

  it("sets no upper bound on passes when maxPasses is unset", () => {
    const text = [pass(1, crit), pass(2, crit), pass(3, crit), pass(4, clean)].join("\n");
    expect(reviewFindings(text, titles, { exists }).passesOk).toBe(true);
    expect(reviewFindings(text, titles, checker).tooMany).toBe(true);
    expect(reviewFindings(text, titles, checker).passesOk).toBe(false);
  });

  it("does not check how the loop ended when loopEnd is off", () => {
    const text = pass(1, crit);
    expect(reviewFindings(text, titles, { exists }).loopEnd).toBeNull();
    expect(reviewFindings(text, titles, checker).loopEnd?.ok).toBe(false);
  });

  it("reports passes numbered from another number", () => {
    const r = reviewFindings([pass(2, crit), pass(3, clean)].join("\n"), titles, { exists });
    expect(r.numbers).toEqual([2, 3]);
    expect(r.passesOk).toBe(false);
  });
});

describe("reviewPasses", () => {
  const folder = (review?: string) => {
    const dir = mkdtempSync(join(tmpdir(), "review-test-"));
    mkdirSync(dir, { recursive: true });
    if (review !== undefined) writeFileSync(join(dir, "review.md"), review);
    return dir;
  };

  it("counts the reviews of a change folder", () => {
    expect(reviewPasses(folder())).toBe(0);
    expect(reviewPasses(folder("| A | OK |\n\n### Findings\nNo findings.\n"))).toBe(1);
    expect(reviewPasses(folder([pass(1, crit), pass(2, clean)].join("\n")))).toBe(2);
  });
});
