import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applySetup, planSetup, prefixProblem, suggestPrefix } from "./setup";
import { setupPlanScreen } from "./screens";
import { loadSteps } from "./content";
import { gitSandbox } from "./testkit";

describe("prefix", () => {
  it("accepts 2 to 6 lowercase letters or digits starting with a letter, never ref", () => {
    for (const ok of ["dp", "abc123", "x9"]) expect(prefixProblem(ok)).toBeNull();
    for (const bad of ["d", "DP", "DP-1", "1dp", "abcdefg", "d p", "ref"]) expect(prefixProblem(bad)).toBeTruthy();
  });

  it("suggests initials from the git user name", () => {
    expect(suggestPrefix("Dmytro Podyachiy")).toBe("dp");
    expect(suggestPrefix("Élodie Ünal-Martin")).toBe("eu");
    expect(suggestPrefix("Dmytro")).toBeNull();
    expect(suggestPrefix("")).toBeNull();
  });
});

describe("setup plan", () => {
  it("copies, installs, commits and tests a new sandbox", () => {
    const sandbox = join(mkdtempSync(join(tmpdir(), "setup-")), "sandbox");
    const plan = planSetup({ prefix: "dp", sandbox });
    expect(plan.exists).toBe(false);
    expect(plan.steps.map((s) => [s.kind, s.run])).toEqual([["copy", true], ["deps", true], ["git", true], ["guard", true], ["tests", true]]);
    expect(plan.steps[0]).toMatchObject({ command: null, label: expect.stringContaining("(sans node_modules)") });
    expect(plan.steps[2].command).toBe('git init && git add -A && git -c user.name=dp -c user.email=dp@dojo.local commit -m "initial catalog app"');
  });

  it("treats an empty or placeholder-only folder as a new sandbox", () => {
    for (const files of [[], [".gitkeep"]]) {
      const sandbox = join(mkdtempSync(join(tmpdir(), "setup-")), "sandbox");
      mkdirSync(sandbox);
      for (const f of files) writeFileSync(join(sandbox, f), "");
      const plan = planSetup({ prefix: "dp", sandbox });
      expect(plan.exists).toBe(false);
      expect(plan.steps.find((s) => s.kind === "copy")!.run).toBe(true);
      expect(setupPlanScreen(loadSteps("."), plan).text).toContain("✨ NOUVEAU");
    }
  });

  it("keeps an existing sandbox and runs only its missing parts", () => {
    const sandbox = gitSandbox();
    const plan = planSetup({ prefix: "dp", sandbox });
    expect(plan.exists).toBe(true);
    expect(plan.steps.map((s) => [s.kind, s.run])).toEqual([["copy", false], ["deps", true], ["git", false], ["guard", true], ["tests", true]]);
  });

  it("leaves a modified file of an existing sandbox unchanged", () => {
    const sandbox = gitSandbox();
    writeFileSync(join(sandbox, "src/app.ts"), "// mine\n");
    const plan = planSetup({ prefix: "dp", sandbox });
    // Nothing to install: only the copy and git steps could touch src/, and both are skipped.
    plan.steps.find((s) => s.kind === "deps")!.run = false;
    expect(applySetup(plan)).toEqual({ ok: true });
    expect(readFileSync(join(sandbox, "src/app.ts"), "utf8")).toBe("// mine\n");
  });

  it("stops on a failing command and keeps its last lines", () => {
    const sandbox = gitSandbox();
    writeFileSync(join(sandbox, "package-lock.json"), "{ broken");
    const result = applySetup(planSetup({ prefix: "dp", sandbox }));
    expect(result).toMatchObject({ ok: false, command: "npm ci" });
    expect((result as { lines: string[] }).lines.length).toBeGreaterThan(0);
    expect((result as { lines: string[] }).lines.length).toBeLessThanOrEqual(15);
  });
});

describe.skipIf(process.env.DOJO_OFFLINE === "1")("setup apply (network)", () => {
  it("builds a sandbox with its dependencies and one commit", () => {
    const sandbox = join(mkdtempSync(join(tmpdir(), "setup-")), "sandbox");
    expect(applySetup(planSetup({ prefix: "dp", sandbox }))).toEqual({ ok: true });
    expect(existsSync(join(sandbox, "src/app.ts"))).toBe(true);
    expect(existsSync(join(sandbox, "node_modules/.bin/vitest"))).toBe(true);
    const log = spawnSync("git", ["log", "--format=%an %s"], { cwd: sandbox, encoding: "utf8" }).stdout.trim().split("\n");
    expect(log).toEqual(["dp initial catalog app"]);
    // node_modules is not committed.
    expect(spawnSync("git", ["ls-files", "node_modules"], { cwd: sandbox, encoding: "utf8" }).stdout).toBe("");
  }, 180_000);

  it("fills the committed placeholder folder and keeps the placeholder out of git", () => {
    const sandbox = join(mkdtempSync(join(tmpdir(), "setup-")), "sandbox");
    mkdirSync(sandbox);
    writeFileSync(join(sandbox, ".gitkeep"), "");
    expect(applySetup(planSetup({ prefix: "dp", sandbox }))).toEqual({ ok: true });
    expect(existsSync(join(sandbox, "src/app.ts"))).toBe(true);
    expect(readdirSync(sandbox)).toContain(".gitkeep");
    const git = (...args: string[]) => spawnSync("git", args, { cwd: sandbox, encoding: "utf8" }).stdout.trim();
    expect(git("log", "--format=%s").split("\n")).toEqual(["initial catalog app"]);
    expect(git("ls-files", ".gitkeep")).toBe("");
    expect(git("status", "--porcelain")).toBe("");
  }, 180_000);
});

describe("the guard", () => {
  it("denies dojo/ to the Read tool and to Bash, out of git", async () => {
    const { guardSettings, writeGuard, hasGuard, GUARD_FILE } = await import("./setup");
    const sandbox = gitSandbox();
    expect(hasGuard(sandbox)).toBe(false);
    writeGuard(sandbox);
    writeGuard(sandbox);
    expect(hasGuard(sandbox)).toBe(true);
    const g = guardSettings();
    expect(g.permissions.deny[0]).toMatch(/^Read\(\/\/.+\/dojo\/\*\*\)$/);
    expect(g.sandbox).toMatchObject({ enabled: true, filesystem: { denyRead: [expect.stringMatching(/\/dojo$/)] }, network: { allowLocalBinding: true } });
    expect(readFileSync(join(sandbox, ".git/info/exclude"), "utf8").match(/settings\.local\.json/g)).toHaveLength(1);
    const status = spawnSync("git", ["status", "--porcelain"], { cwd: sandbox, encoding: "utf8" }).stdout;
    expect(status).not.toContain(GUARD_FILE.split("/").pop());
  });
});
