import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { GateResult } from "../gates/lib/types";
import { loadSteps } from "./content";
import { advance, award, beltOf, gateProblem, initProgress, loadAchievements, recordGate, recordRescue, recordSetup, serveHint, type Achievement } from "./scoring";
import { dojoDir, write } from "./testkit";

/** Two steps built from the demo file: 1 (🟡 Plan) and 2 (🟠 Implement). */
function twoSteps(): string {
  const demo = readFileSync(join(dojoDir, "fixtures/demo/steps/99-demo.md"), "utf8");
  const root = mkdtempSync(join(tmpdir(), "dojo-content-"));
  write(root, {
    "steps/01-plan.md": demo.replace("step: 99", "step: 1").replace("title: Note", "title: Plan"),
    "steps/02-implement.md": demo.replace("step: 99", "step: 2").replace("title: Note", "title: Implement").replace("belt: 🟡", "belt: 🟠"),
  });
  return root;
}

const root = twoSteps();
const steps = loadSteps(root);
const defs = loadAchievements();
const NOW = "2026-10-30T10:00:00.000Z";
const journey = () => initProgress({ prefix: "dp", sandboxPath: "../sandbox", contentRoot: root, now: NOW }, steps);
const runner = (step: number, ok = true): GateResult => ({ step, verdict: ok ? "PASS" : "FAIL", checks: [{ id: "a", ok, msg: "m" }] });
const reply = (step: number, stars: 1 | 2 | 3) => ({
  verdict: "PASS",
  checks: runner(step).checks,
  judge: { quality: stars >= 2, touch: stars === 3 ? "my rule" : null, good: [], missing: [], tip: "" },
});
const gate = (p: ReturnType<typeof journey>, step: number, stars: 0 | 1 | 2 | 3) =>
  recordGate(p, steps, stars ? reply(step, stars) : { verdict: "FAIL", checks: runner(step, false).checks, tip: "t" }, runner(step, stars > 0), NOW, defs);

describe("hints", () => {
  it("serves 1, 2, 3, then 3 again, and counts every request", () => {
    const p = journey();
    expect([1, 2, 3, 4].map(() => serveHint(p, steps).level)).toEqual([1, 2, 3, 3]);
    expect(p.steps[1]).toMatchObject({ hints: 4, stars: 0 });
  });

  it("never costs stars", () => {
    const p = journey();
    for (let i = 0; i < 3; i++) serveHint(p, steps);
    gate(p, 1, 3);
    expect(p.steps[1]).toMatchObject({ stars: 3, hints: 3 });
  });
});

describe("belts and advance", () => {
  it("awards the step's belt on its first pass", () => {
    const p = journey();
    expect(beltOf(p, steps)).toBe("⚪");
    gate(p, 1, 0);
    expect(p.lastGate?.newBelt).toBeNull();
    gate(p, 1, 2);
    expect(p.lastGate?.newBelt).toBe("🟡");
    gate(p, 1, 3);
    expect(p.lastGate?.newBelt).toBeNull();
    expect(p.summary).toMatchObject({ belt: "🟡", title: "Plan", position: "1/2", stars: 3 });
  });

  it("refuses to advance before a pass, then freezes the earlier step", () => {
    const p = journey();
    expect(() => advance(p, steps)).toThrow(/pas encore validée/);
    gate(p, 1, 2);
    advance(p, steps);
    expect(p.current).toEqual({ step: 2, screen: "brief" });
    expect(() => gate(p, 1, 3)).toThrow(/figé/);
    expect(p.steps[1].stars).toBe(2);
  });

  it("ends the journey after the last step", () => {
    const p = journey();
    gate(p, 1, 1);
    advance(p, steps);
    gate(p, 2, 1);
    advance(p, steps);
    expect(p).toMatchObject({ finished: true, current: { step: 2, screen: "end" } });
    expect(p.summary.belt).toBe("🟠");
  });
});

describe("rescue records", () => {
  it("drops a passed step to one fixed star and blocks re-gating", () => {
    const p = journey();
    gate(p, 1, 2);
    recordRescue(p, steps, 1, NOW, defs);
    expect(p.steps[1]).toMatchObject({ status: "passed", rescued: true, stars: 1 });
    expect(() => gate(p, 1, 3)).toThrow(/sauvée/);
  });

  it("awards the belt on a rescue", () => {
    const p = journey();
    expect(recordRescue(p, steps, 1, NOW, defs).newBelt).toBe("🟡");
  });
});

describe("achievements", () => {
  it("awards 🩸 Premier sang on the first pass, once", () => {
    const p = journey();
    gate(p, 1, 0);
    expect(p.lastGate?.newAchievements).toEqual([]);
    gate(p, 1, 1);
    expect(p.lastGate?.newAchievements).toEqual(["premier-sang"]);
    gate(p, 1, 2);
    advance(p, steps);
    gate(p, 2, 1);
    expect(p.lastGate?.newAchievements).not.toContain("premier-sang");
    expect(p.achievements.filter((a) => a === "premier-sang")).toHaveLength(1);
  });

  it("awards ♻️ Forgeron on a 2 → 3 upgrade only", () => {
    const p = journey();
    gate(p, 1, 1);
    gate(p, 1, 3);
    expect(p.achievements).not.toContain("forgeron");
    const q = journey();
    gate(q, 1, 2);
    gate(q, 1, 3);
    expect(q.lastGate?.newAchievements).toContain("forgeron");
  });

  it("awards 🧘 Sans filet and 🥋 Ceinture noire when every step passes without help", () => {
    const p = journey();
    gate(p, 1, 1);
    advance(p, steps);
    gate(p, 2, 1);
    expect(p.lastGate?.newAchievements).toEqual(["sans-filet", "ceinture-noire"]);
  });

  it("withholds 🧘 Sans filet after a hint or a rescue", () => {
    const p = journey();
    serveHint(p, steps);
    gate(p, 1, 1);
    advance(p, steps);
    recordRescue(p, steps, 2, NOW, defs);
    expect(p.achievements).toContain("ceinture-noire");
    expect(p.achievements).not.toContain("sans-filet");
  });

  it("supports step-specific conditions and rejects unknown ones", () => {
    const p = journey();
    gate(p, 1, 1);
    const archiviste: Achievement = { id: "archiviste", icon: "📚", title: "Archiviste", description: "", when: "step-passed:1" };
    expect(award(p, steps, { kind: "gate", step: 1, stars: 1, previousBest: 1 }, [archiviste])).toEqual(["archiviste"]);
    expect(() => award(p, steps, { kind: "gate", step: 1, stars: 1, previousBest: 1 }, [{ ...archiviste, id: "x", when: "nope" }])).toThrow(/unknown condition/);
  });
});

describe("setup (step 0)", () => {
  const withSetup = () => {
    const dir = mkdtempSync(join(tmpdir(), "dojo-content-"));
    write(dir, {
      "steps/00-setup.md": readFileSync(join(dojoDir, "steps/00-setup.md"), "utf8"),
      "steps/01-plan.md": readFileSync(join(root, "steps/01-plan.md"), "utf8"),
    });
    return loadSteps(dir);
  };
  const setupSteps = withSetup();
  const start = () => initProgress({ prefix: "dp", sandboxPath: "../sandbox", contentRoot: "x", now: NOW, screen: "setup" }, setupSteps);

  it("records a PASS as step 0 passed, belt ⚪, no stars and no achievement", () => {
    const p = start();
    expect(p.current).toEqual({ step: 0, screen: "setup" });
    recordSetup(p, setupSteps, runner(0, false), NOW);
    expect(p.steps[0]).toMatchObject({ status: "open", attempts: 1, stars: 0 });
    recordSetup(p, setupSteps, runner(0), NOW);
    expect(p.steps[0]).toMatchObject({ status: "passed", attempts: 2, stars: 0 });
    expect(p.lastGate).toMatchObject({ step: 0, verdict: "PASS", stars: 0, newBelt: null, newAchievements: [] });
    expect(beltOf(p, setupSteps)).toBe("⚪");
    expect(p.achievements).toEqual([]);
  });

  it("leaves 🩸 Premier sang to the first step 1 pass", () => {
    const p = start();
    recordSetup(p, setupSteps, runner(0), NOW);
    advance(p, setupSteps);
    expect(p.current).toEqual({ step: 1, screen: "brief" });
    recordGate(p, setupSteps, reply(1, 1), runner(1), NOW, defs);
    // Steps 0 and 1 are the whole content here, so the « all passed » ones come too.
    expect(p.lastGate?.newAchievements[0]).toBe("premier-sang");
    expect(p.lastGate?.newBelt).toBe("🟡");
  });

  it("is refused once step 0 is behind", () => {
    const p = start();
    recordSetup(p, setupSteps, runner(0), NOW);
    advance(p, setupSteps);
    expect(() => recordSetup(p, setupSteps, runner(0), NOW)).toThrow(/déjà terminée/);
  });
});

describe("🔁 Boucle vertueuse", () => {
  const real = loadSteps(".");
  const reviewJourney = () => {
    const p = initProgress({ prefix: "dp", sandboxPath: "../sandbox", contentRoot: ".", now: NOW }, real);
    p.current.step = 3;
    return p;
  };
  const pass3 = (p: ReturnType<typeof reviewJourney>, passes: number) =>
    recordGate(p, real, reply(3, 1), runner(3), NOW, defs, { reviewPasses: passes });

  it("is not awarded for a single review", () => {
    const p = reviewJourney();
    pass3(p, 1);
    expect(p.steps[3].reviewPasses).toBe(1);
    expect(p.achievements).not.toContain("boucle-vertueuse");
  });

  it("is awarded for two passes, and shown on the result panel", async () => {
    const { gateResultScreen } = await import("./screens");
    const p = reviewJourney();
    pass3(p, 2);
    expect(p.lastGate?.newAchievements).toContain("boucle-vertueuse");
    expect(gateResultScreen(p, real, defs).text).toContain("🔁 « Boucle vertueuse »");
  });

  it("is not awarded on a FAIL", () => {
    const p = reviewJourney();
    recordGate(p, real, { verdict: "FAIL", checks: runner(3, false).checks, tip: "t" }, runner(3, false), NOW, defs, { reviewPasses: 2 });
    expect(p.achievements).not.toContain("boucle-vertueuse");
    expect(p.steps[3].reviewPasses).toBeUndefined();
  });

  it("counts the reviews of the ticket's review.md, on a review step only", async () => {
    const { gateFacts } = await import("./scoring");
    const sandbox = mkdtempSync(join(tmpdir(), "dojo-facts-"));
    write(sandbox, { ".sdd/changes/t1-x/review.md": "## Pass 1\n\n## Pass 2\n" });
    expect(gateFacts(real, 3, sandbox)).toEqual({ reviewPasses: 2 });
    expect(gateFacts(real, 2, sandbox)).toEqual({});
    expect(gateFacts(real, 3, mkdtempSync(join(tmpdir(), "dojo-facts-")))).toEqual({});
  });
});

describe("🔍 Chasseur d'angles morts", () => {
  const real = loadSteps(".");
  const step5 = () => {
    const p = initProgress({ prefix: "dp", sandboxPath: "../sandbox", contentRoot: ".", now: NOW }, real);
    p.current.step = 5;
    return p;
  };
  const proposal = (call: string) => {
    const sandbox = mkdtempSync(join(tmpdir(), "dojo-facts-"));
    write(sandbox, { ".sdd/changes/t2-x/proposal.md": `# T2\n\n## Needs your call\n\n${call}\n` });
    return sandbox;
  };
  const OPEN = "- [OPEN] `scripts/release-notes.ts:4` reads `currentVersion`: migrate it here?";
  const DECIDED = "- [DECIDED] `scripts/release-notes.ts` is migrated in task 3.";

  it("reads an [OPEN] item naming release-notes, on its continuation lines too, at the T2 plan step only", async () => {
    const { gateFacts } = await import("./scoring");
    expect(gateFacts(real, 5, proposal(OPEN))).toEqual({ landmine: true });
    expect(gateFacts(real, 5, proposal("- [OPEN] A consumer script reads the old field:\n  `scripts/release-notes.ts:4`"))).toEqual({ landmine: true });
    expect(gateFacts(real, 5, proposal(DECIDED))).toEqual({ landmine: false });
    expect(gateFacts(real, 1, proposal(OPEN))).toEqual({});
  });

  it("is awarded on the first PASS with an [OPEN] on release-notes, and shown on the result panel", async () => {
    const { gateFacts } = await import("./scoring");
    const { gateResultScreen } = await import("./screens");
    const p = step5();
    recordGate(p, real, reply(5, 1), runner(5), NOW, defs, gateFacts(real, 5, proposal(OPEN)));
    expect(p.lastGate?.newAchievements).toContain("chasseur-angles-morts");
    expect(gateResultScreen(p, real, defs).text).toContain("🔍 « Chasseur d'angles morts »");
  });

  it("is not awarded when release-notes is only a [DECIDED] item", async () => {
    const { gateFacts } = await import("./scoring");
    const p = step5();
    recordGate(p, real, reply(5, 2), runner(5), NOW, defs, gateFacts(real, 5, proposal(DECIDED)));
    expect(p.achievements).not.toContain("chasseur-angles-morts");
  });

  it("is not awarded on a FAIL", async () => {
    const { gateFacts } = await import("./scoring");
    const p = step5();
    recordGate(p, real, { verdict: "FAIL", checks: runner(5, false).checks, tip: "t" }, runner(5, false), NOW, defs, gateFacts(real, 5, proposal(OPEN)));
    expect(p.achievements).not.toContain("chasseur-angles-morts");
    expect(p.steps[5].landmine).toBeUndefined();
  });
});

describe("a bonus step", () => {
  // Steps 1 (🟡) and 2 (🟠), then the real Retro bonus as step 3.
  const bonusRoot = twoSteps();
  write(bonusRoot, { "steps/03-retro.md": readFileSync(join(dojoDir, "steps/06-retro.md"), "utf8").replace("step: 6", "step: 3") });
  const all = loadSteps(bonusRoot);
  const start = () => initProgress({ prefix: "dp", sandboxPath: "../sandbox", contentRoot: bonusRoot, now: NOW }, all);
  const pass = (p: ReturnType<typeof start>, step: number, stars: 1 | 2 | 3) => recordGate(p, all, reply(step, stars), runner(step), NOW, defs);

  it("awards 🥋 and 🧘 on the last checked step's result, with the bonus still ahead", () => {
    const p = start();
    pass(p, 1, 1);
    advance(p, all);
    pass(p, 2, 1);
    expect(p.lastGate?.newAchievements).toEqual(["sans-filet", "ceinture-noire"]);
  });

  it("is left with advance without a pass, to the end, and the belt stays 🟠", () => {
    const p = start();
    pass(p, 1, 1);
    advance(p, all);
    pass(p, 2, 1);
    advance(p, all);
    expect(p.current).toEqual({ step: 3, screen: "brief" });
    expect(p.summary).toMatchObject({ position: "bonus", belt: "🟠" });
    advance(p, all);
    expect(p).toMatchObject({ finished: true, current: { step: 3, screen: "end" } });
    expect(beltOf(p, all)).toBe("🟠");
    expect(p.steps[3].status).not.toBe("passed");
  });

  it("keeps 🧘 Sans filet when hints are read on it", () => {
    const p = start();
    pass(p, 1, 1);
    advance(p, all);
    pass(p, 2, 1);
    advance(p, all);
    serveHint(p, all);
    serveHint(p, all);
    advance(p, all);
    expect(p.achievements).toEqual(expect.arrayContaining(["sans-filet", "ceinture-noire"]));
  });

  it("refuses a gate or a rescue", () => {
    const p = start();
    pass(p, 1, 1);
    advance(p, all);
    pass(p, 2, 1);
    advance(p, all);
    expect(gateProblem(p, 3, all)).toMatch(/le bonus n'est pas vérifié/);
    expect(() => recordGate(p, all, reply(3, 1), runner(3), NOW, defs)).toThrow(/le bonus n'est pas vérifié/);
    expect(() => recordRescue(p, all, 3, NOW, defs)).toThrow(/le bonus n'est pas vérifié/);
  });
});
