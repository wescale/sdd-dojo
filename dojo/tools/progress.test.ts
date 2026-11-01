import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { run } from "./dojo";
import { loadProgress, progressFile, saveProgress, type Progress } from "./progress";

beforeEach(() => {
  process.env.DOJO_STATE_DIR = mkdtempSync(join(tmpdir(), "dojo-state-"));
});

const init = () => run(["init", "--content", "fixtures/demo", "--prefix", "dp"]);

describe("init and state", () => {
  it("creates progress.json on the first step's brief", async () => {
    const out = (await init()) as { screen: string; text: string };
    expect(out.screen).toBe("brief");
    const p = loadProgress()!;
    expect(p).toMatchObject({ version: 1, prefix: "dp", sandboxPath: "../sandbox", contentRoot: "fixtures/demo", current: { step: 99, screen: "brief" } });
    expect(p.steps[99]).toEqual({ status: "open", attempts: 0, hints: 0, rescued: false, stars: 0, bestStarsAt: null, touch: null, openedAt: expect.any(String) });
    expect(p.summary).toEqual({ belt: "⚪", title: "Note", position: "1/1", stars: 0, achievements: 0, finished: false });
  });

  it("refuses a second init without --force, and checks the prefix", async () => {
    await init();
    await expect(init()).rejects.toThrow(/already exists/);
    await expect(run(["init", "--content", "fixtures/demo", "--prefix", "DP!", "--force"])).rejects.toThrow(/prefix/);
  });

  it("greets a first visit without « Bon retour »", async () => {
    await init();
    const out = (await run(["state"])) as { screen: string; text: string };
    expect(out.screen).toBe("brief");
    expect(out.text).not.toContain("Bon retour");
  });

  it("shows the welcome screen when there is no journey yet, and creates nothing", async () => {
    const out = (await run(["state"])) as { screen: string; text: string; menu: { options: { action: string }[] } };
    expect(out.screen).toBe("welcome");
    expect(out.text).toContain("Bienvenue au dojo");
    expect(out.menu.options.map((o) => o.action)).toEqual(["setup-prefix", "pause"]);
    expect(readdirSync(process.env.DOJO_STATE_DIR!)).toEqual([]);
  });

  it("resumes on the screen that was left, including the last gate result", async () => {
    await init();
    const p = loadProgress()!;
    p.current.screen = "gate-result";
    p.lastGate = {
      step: 99, at: "2026-10-30T10:00:00.000Z", verdict: "FAIL",
      checks: [{ id: "risques", ok: false, msg: "pas de section ## Risques" }],
      judge: null, tip: "Ajoute une section ## Risques.", judgeDropped: null, stars: 0, best: 0, newBelt: null, newAchievements: [],
    };
    saveProgress(p);
    // A new conductor session after /clear only has the file to go on.
    const out = (await run(["state"])) as { screen: string; text: string; menu: { options: { action: string }[] } };
    expect(out.screen).toBe("gate-result");
    expect(out.text).toContain("Bon retour, dp");
    expect(out.text).toContain("✗ risques  pas de section ## Risques");
    expect(out.menu.options.map((o) => o.action)).toEqual(["gate", "hint", "rescue-plan"]);
  });

  it("resumes on the menu after a hint", async () => {
    await init();
    await run(["hint"]);
    expect(await run(["state"])).toMatchObject({ screen: "menu" });
  });
});

describe("atomic writes", () => {
  it("leaves the previous file whole when a write fails midway", async () => {
    await init();
    const before = readFileSync(progressFile(), "utf8");
    const broken = loadProgress() as Progress & { loop?: unknown };
    broken.loop = broken; // JSON.stringify throws: the write dies before the rename
    expect(() => saveProgress(broken)).toThrow();
    expect(readFileSync(progressFile(), "utf8")).toBe(before);
    expect(readdirSync(process.env.DOJO_STATE_DIR!)).toEqual(["progress.json"]);
  });

  it("ignores a temp file left by a crashed process", async () => {
    await init();
    writeFileSync(`${progressFile()}.12345.tmp`, '{"version": 1, "pre');
    expect(loadProgress()?.prefix).toBe("dp");
    expect(existsSync(progressFile())).toBe(true);
  });
});
