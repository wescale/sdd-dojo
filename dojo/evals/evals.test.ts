import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadSteps } from "../tools/content";
import { brokenEvals, dojoDir, exitCode, insideRepo, loadStepEvals, makeReport, makeSandbox, table, type EvalResult } from "./lib";
import { buildPrompt } from "./run";

const result = (ok: boolean, extra: Partial<EvalResult> = {}): EvalResult => ({ kind: "broken", name: "x", expected: "FAIL a", actual: ok ? "FAIL a" : "PASS", ok, ms: 1200, ...extra });

describe("report", () => {
  it("is green only when every expectation is met", () => {
    expect(makeReport(99, "fixtures/demo", "2.1", "t", [result(true), result(true)]).ok).toBe(true);
    const red = makeReport(99, "fixtures/demo", "2.1", "t", [result(true), result(false)]);
    expect(red.ok).toBe(false);
    expect(exitCode(red)).toBe(1);
    expect(exitCode(makeReport(99, "x", "2.1", "t", []))).toBe(1);
  });

  it("prints one row per eval with the judge's three stars", () => {
    const text = table(makeReport(99, "fixtures/demo", "2.1", "t", [
      result(true),
      { kind: "judge", name: "3× same sandbox", expected: "same stars", actual: "disagree", ok: false, stars: [2, 2, 1], ms: 90000 },
      { kind: "participant", name: "seed", expected: "FAIL", actual: "FAIL risques", ok: true, skillCreator: true, ms: 60000 },
    ]));
    expect(text).toContain("disagree (⭐⭐ · ⭐⭐ · ⭐)");
    expect(text).toMatch(/✓ +participant +seed +FAIL +FAIL risques +skill-creator +60s/);
    expect(text).toContain("1 expectation(s) failed.");
  });
});

describe("sandboxes", () => {
  it("are created outside the repository", () => {
    const sandbox = makeSandbox({ base: "template" }, "fixtures/demo", "test");
    expect(insideRepo(sandbox)).toBe(false);
    expect(insideRepo(join(dojoDir, "fixtures"))).toBe(true);
    expect(insideRepo(mkdtempSync(join(tmpdir(), "x-")))).toBe(false);
  });
});

describe("demo evals", () => {
  it("fail every broken copy of the demo state on the named check", async () => {
    const results = await brokenEvals(99, await loadStepEvals(99), "fixtures/demo");
    expect(results.length).toBeGreaterThanOrEqual(4);
    expect(results.filter((r) => !r.ok)).toEqual([]);
  });

  it("build participant prompts at three levels from the brief", async () => {
    const input = await loadStepEvals(99);
    const step = loadSteps("fixtures/demo")[0];
    const seed = buildPrompt(step, "seed", input);
    expect(seed).toContain('un skill nommé "ev-note"');
    expect(seed).not.toContain("Mes ajouts");
    expect(seed).not.toContain("Risques");
    const contract = buildPrompt(step, "contract", input);
    expect(contract).toContain("Mes ajouts :\n- .claude/skills/ev-note/SKILL.md a un frontmatter");
    expect(contract).toContain("- une section ## Risques liste au moins 2 risques");
    expect(contract).not.toContain("Questions ouvertes");
    expect(buildPrompt(step, "own", input)).toContain("Questions ouvertes");
    expect(seed).toContain("Write the skill folder to skill-draft/ev-note/");
  });
});

describe("step 1 evals", () => {
  it("fail every broken copy of the step 1 state on the named check", async () => {
    // The gate runs nothing, so the copies need no dependencies: no network, no `npm ci`.
    const results = await brokenEvals(1, { ...(await loadStepEvals(1)), install: false }, ".");
    expect(results).toHaveLength(12);
    expect(results.filter((r) => !r.ok)).toEqual([]);
  });

  it("build a seed prompt that leaves the whole contract to the participant", async () => {
    const input = await loadStepEvals(1);
    const step = loadSteps(".").find((s) => s.step === 1)!;
    const seed = buildPrompt(step, "seed", input);
    expect(seed).toContain('un skill nommé "ev-plan"');
    for (const word of ["Needs your call", "OPEN", "DECIDED", "Domain", "WHEN", "THEN", "Scenario", "commande", "backtick", "chemin", "blind", "angle"]) {
      expect(seed.split("You are running without")[0]).not.toContain(word);
    }
    expect(buildPrompt(step, "contract", input)).toContain("- proposal.md a une section ## Needs your call");
    expect(buildPrompt(step, "own", input)).toContain("l'alternative écartée");
  });
});
