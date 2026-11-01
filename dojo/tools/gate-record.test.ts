import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { runGate } from "../gates/run";
import type { GateResult } from "../gates/lib/types";
import { loadSteps } from "./content";
import { run } from "./dojo";
import { panelFile } from "./panel";
import { loadProgress, newRecord, saveProgress } from "./progress";
import { initProgress, loadAchievements, recordGate, starsFor, validateGateReply } from "./scoring";
import { dojoDir, freshStateDir, gitSandbox, passingDemoSandbox } from "./testkit";

const steps = loadSteps("fixtures/demo");
const defs = loadAchievements();
const NOW = "2026-10-30T10:00:00.000Z";
const journey = () => initProgress({ prefix: "dp", sandboxPath: "../sandbox", contentRoot: "fixtures/demo", now: NOW }, steps);
const judge = (quality: boolean, touch: string | null) => ({ quality, touch, good: ["bien"], missing: [], tip: "" });
const passReply = (runner: GateResult, quality: boolean, touch: string | null) => ({ verdict: "PASS", checks: runner.checks, judge: judge(quality, touch) });

let passing: GateResult;
let failing: GateResult;
beforeEach(async () => {
  freshStateDir();
  passing = (await runGate(99, passingDemoSandbox(), "dp", "fixtures/demo")) as GateResult;
  failing = (await runGate(99, gitSandbox(), "dp", "fixtures/demo")) as GateResult;
});

describe("stars", () => {
  it("computes 0 to 3 from the verdict and the judge", () => {
    expect(starsFor("FAIL", null)).toBe(0);
    expect(starsFor("PASS", null)).toBe(1);
    expect(starsFor("PASS", judge(false, null))).toBe(1);
    expect(starsFor("PASS", judge(true, null))).toBe(2);
    expect(starsFor("PASS", judge(true, "« Every risk cites its criterion »"))).toBe(3);
  });

  it("records 1 star for a touch without quality", () => {
    const p = journey();
    recordGate(p, steps, passReply(passing, false, "Every risk names its criterion."), passing, NOW, defs);
    expect(p.steps[99]).toMatchObject({ status: "passed", stars: 1, attempts: 1, touch: null });
  });

  it("keeps the best result on a worse retry, and counts every attempt", () => {
    const p = journey();
    recordGate(p, steps, passReply(passing, true, "Every risk names its criterion."), passing, NOW, defs);
    recordGate(p, steps, passReply(passing, false, null), passing, "2026-10-30T11:00:00.000Z", defs);
    expect(p.steps[99]).toMatchObject({ stars: 3, attempts: 2, bestStarsAt: NOW, touch: "Every risk names its criterion." });
    expect(p.lastGate).toMatchObject({ stars: 1, best: 3 });
  });
});

describe("reply validated against the script", () => {
  it("records the runner's FAIL when the agent claims PASS", () => {
    const p = journey();
    recordGate(p, steps, { verdict: "PASS", checks: passing.checks, judge: judge(true, "x") }, failing, NOW, defs);
    expect(p.lastGate).toMatchObject({ verdict: "FAIL", checks: failing.checks, judge: null, stars: 0 });
    expect(p.lastGate?.judgeDropped).toMatch(/PASS.*FAIL/);
    expect(p.steps[99]).toMatchObject({ status: "open", stars: 0, attempts: 1 });
  });

  it("drops the judge of a malformed reply and keeps the runner's PASS", () => {
    const p = journey();
    recordGate(p, steps, "Everything looks great!", passing, NOW, defs);
    expect(p.lastGate).toMatchObject({ verdict: "PASS", judge: null, stars: 1 });
    expect(p.lastGate?.judgeDropped).toBeTruthy();
  });

  it("validates the shape and refuses stated stars", () => {
    expect(validateGateReply(passReply(passing, true, null))).toMatchObject({ ok: true });
    expect(validateGateReply({ verdict: "FAIL", checks: failing.checks, tip: "Ajoute ## Risques." })).toMatchObject({ ok: true });
    const errors = (r: unknown) => (validateGateReply(r) as { errors: string[] }).errors;
    expect(errors({ ...passReply(passing, true, null), stars: 2 })).toContain("the reply states stars: the dojo computes them");
    expect(errors({ verdict: "PASS", checks: passing.checks })).toContain("a PASS reply needs a judge part");
    expect(errors({ verdict: "FAIL", checks: failing.checks, tip: "x", judge: judge(true, null) })).toContain("a FAIL reply has no judge part");
    expect(errors({ verdict: "MAYBE", checks: [] })).toHaveLength(2);
  });

  it("does not gate a step that is no longer current", () => {
    const p = journey();
    p.current.step = 100;
    expect(() => recordGate(p, steps, passReply(passing, true, null), passing, NOW, defs)).toThrow(/plus l'étape en cours/);
  });
});

describe("record-gate and validate-gate commands", () => {
  const cli = (args: string[], input: string) =>
    spawnSync("npx", ["tsx", "tools/dojo.ts", ...args, "--json"], { cwd: dojoDir, input, encoding: "utf8", env: process.env });

  it("re-runs the gate on the journey's sandbox and records the result", async () => {
    const sandbox = passingDemoSandbox();
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp", "--sandbox", relative(dojoDir, sandbox)]);
    const out = cli(["record-gate", "--stdin"], JSON.stringify(passReply(passing, true, null)));
    expect(out.status).toBe(0);
    expect(JSON.parse(out.stdout)).toMatchObject({ screen: "gate-result" });
    expect(loadProgress()?.steps[99]).toMatchObject({ status: "passed", stars: 2 });
    // The band shows the result: record-gate writes the panel like every other command.
    const panel = JSON.parse(readFileSync(panelFile(), "utf8"));
    expect(panel.buttons.map((b: { label: string }) => b.label)).toContain("➡️ Étape suivante");
    expect(panel.tabs.flow.map((l: string | { text: string }) => (typeof l === "string" ? l : l.text)).join("\n")).toMatch(/✓ /);
  });

  it("records the reply that dojo-gate saved, then forgets it", async () => {
    const sandbox = passingDemoSandbox();
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp", "--sandbox", relative(dojoDir, sandbox)]);
    expect(JSON.parse(cli(["save-gate-reply"], JSON.stringify(passReply(passing, false, null))).stdout)).toEqual({ saved: true });
    expect(JSON.parse(cli(["record-gate"], "").stdout)).toMatchObject({ screen: "gate-result" });
    expect(loadProgress()?.steps[99]).toMatchObject({ stars: 1, attempts: 1 });
    // Nothing saved: the judge part is dropped and the runner's verdict is kept.
    cli(["record-gate"], "");
    expect(loadProgress()?.lastGate).toMatchObject({ verdict: "PASS", judge: null, judgeDropped: expect.any(String) });
  });

  it("prints a screen as text with a §MENU line, and --json as JSON", async () => {
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp"]);
    const text = spawnSync("npx", ["tsx", "tools/dojo.ts", "state"], { cwd: dojoDir, encoding: "utf8", env: process.env }).stdout.trim().split("\n");
    expect(text[0]).toMatch(/^━+$/);
    expect(text.at(-1)).toMatch(/^§MENU \{"question":"Que veux-tu faire \?/);
    expect(JSON.parse(text.at(-1)!.slice(6)).options).toHaveLength(3);
    const context = spawnSync("npx", ["tsx", "tools/dojo.ts", "context"], { cwd: dojoDir, encoding: "utf8", env: process.env }).stdout;
    expect(JSON.parse(context)).toMatchObject({ step: 99, prefix: "dp" });
  });

  it("accepts a reply wrapped in a code fence, and reports shape errors", () => {
    expect(JSON.parse(cli(["validate-gate"], "```json\n" + JSON.stringify(passReply(passing, true, null)) + "\n```").stdout)).toEqual({ ok: true });
    expect(JSON.parse(cli(["validate-gate"], '{"verdict":"PASS","stars":3}').stdout)).toMatchObject({ ok: false });
  });
});

describe("context", () => {
  it("names the step's skill and the window start for the judge, at steps 0, 1 and 2", async () => {
    const steps = loadSteps(".");
    const p = initProgress({ prefix: "dp", sandboxPath: "../sandbox", contentRoot: ".", now: "2026-11-01T10:00:00.000Z", screen: "setup" }, steps);
    saveProgress(p);
    const at = async (step: number) => {
      const q = loadProgress()!;
      q.current = { step, screen: "brief" };
      q.steps[step] ??= newRecord();
      saveProgress(q);
      return (await run(["context"])) as Record<string, unknown>;
    };
    const zero = await at(0);
    expect(zero).toMatchObject({ step: 0, prefix: "dp", since: "2026-11-01T10:00:00.000Z" });
    expect(zero).not.toHaveProperty("skill");
    expect(await at(1)).toMatchObject({ step: 1, skill: "dp-plan", since: "2026-11-01T10:00:00.000Z" });
    expect(await at(2)).toMatchObject({ step: 2, skill: "dp-implement", since: "2026-11-01T10:00:00.000Z" });
  });
});
