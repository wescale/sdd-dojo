import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { loadSteps } from "./content";
import { run } from "./dojo";
import { argvOf, buttonOf } from "./panel";
import { loadProgress, newRecord, saveProgress } from "./progress";
import { applyRescue, planRescue } from "./rescue";
import { initProgress } from "./scoring";
import type { ScreenOutput } from "./screens";
import { dojoDir, freshStateDir, gitSandbox, write } from "./testkit";

const git = (sandbox: string, ...args: string[]) =>
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: sandbox, encoding: "utf8" }).stdout.trim();
const SKILL = ".claude/skills/dp-implement/SKILL.md";

/** A journey on step 1, passed, whose sandbox holds the rescued (uncommitted) T1 plan. */
function step1Passed(): string {
  const sandbox = gitSandbox();
  applyRescue(planRescue({ step: 1, prefix: "dp", sandbox, contentRoot: "." }));
  git(sandbox, "reset", "-q", "--soft", "HEAD~1"); // the plan as step 1 leaves it: not committed
  const steps = loadSteps(".");
  const p = initProgress({ prefix: "dp", sandboxPath: relative(dojoDir, sandbox), contentRoot: ".", now: "2026-11-01T10:00:00.000Z" }, steps);
  p.steps[0] = { ...newRecord(), status: "passed" };
  p.steps[1] = { ...newRecord(), status: "passed", stars: 1 };
  p.current = { step: 1, screen: "gate-result" };
  saveProgress(p);
  return sandbox;
}

const screen = async (...argv: string[]) => (await run(argv)) as ScreenOutput;
const buttons = (out: ScreenOutput) => out.panel.buttons.map((b) => b.label);

beforeEach(() => {
  freshStateDir();
});

describe("freeze before step 2", () => {
  it("shows the commit and commits nothing before ✅ Vas-y, also after a restart", async () => {
    const sandbox = step1Passed();
    const out = await screen("advance");
    expect(out.screen).toBe("freeze");
    expect(out.text).toContain("git add -A");
    expect(out.text).toContain('git commit --allow-empty -m "dojo: plan T1"');
    expect(out.panel.buttons).toEqual([
      { label: "✅ Vas-y", hotkey: "o", run: { tool: ["freeze-apply"] } },
    ]);
    expect(git(sandbox, "rev-list", "--count", "HEAD")).toBe("1");
    expect(loadProgress()!.current).toEqual({ step: 2, screen: "freeze" });

    expect((await screen("state")).screen).toBe("freeze");
  });

  it("commits the plan as the prefix, then shows the brief with 🔄 Rejouer T1", async () => {
    const sandbox = step1Passed();
    await screen("advance");
    const out = await screen("freeze-apply");
    const sha = git(sandbox, "rev-parse", "HEAD");
    expect(git(sandbox, "log", "-1", "--format=%s|%an")).toBe("dojo: plan T1|dp");
    expect(git(sandbox, "status", "--short")).toBe("");
    expect(loadProgress()!.steps[2].planCommit).toBe(sha);
    expect(out.screen).toBe("brief");
    expect(out.panel.note).toMatchObject({ text: expect.stringContaining(sha.slice(0, 7)) });
    expect(out.panel.buttons).toContainEqual({ label: "🔄 Rejouer T1", hotkey: "j", run: { tool: ["replay-plan"] } });
    await expect(run(["freeze-apply"])).rejects.toThrow(/déjà commité/);
  });
});

describe("🔄 Rejouer T1", () => {
  it("lists what goes, resumes on it, and resets to the plan keeping the skill", async () => {
    const sandbox = step1Passed();
    await screen("advance");
    await screen("freeze-apply");
    const sha = git(sandbox, "rev-parse", "HEAD");
    const tasks = join(sandbox, git(sandbox, "ls-files", ".sdd/changes").split("\n").find((f) => f.endsWith("tasks.md"))!);
    write(sandbox, { "src/routes/environments.ts": "export {};\n", [SKILL]: "---\nname: dp-implement\ndescription: v1\n---\n" });
    writeFileSync(tasks, readFileSync(tasks, "utf8").replaceAll("- [ ]", "- [x]"));
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", "feat(t1): run");
    write(sandbox, { "scratch.txt": "x\n", [SKILL]: "---\nname: dp-implement\ndescription: v2\n---\n" });

    const plan = await screen("replay-plan");
    expect(plan.screen).toBe("replay");
    expect(plan.text).toContain(`git reset --hard ${sha.slice(0, 7)}`);
    expect(plan.text).toContain("scratch.txt");
    expect(plan.menu!.options.map((o) => o.label)).toEqual(["✅ Vas-y", "↩️ Retour"]);
    expect((await screen("state")).screen).toBe("replay");

    const out = await screen("replay-apply");
    expect(out.screen).toBe("brief");
    expect(out.panel.note).toMatchObject({ text: expect.stringContaining("/dp-implement T1") });
    expect(git(sandbox, "rev-parse", "HEAD")).toBe(sha);
    expect(readFileSync(tasks, "utf8")).not.toContain("- [x]");
    expect(readFileSync(join(sandbox, SKILL), "utf8")).toContain("description: v2");
    await expect(run(["replay-apply"])).rejects.toThrow(/Rejouer/);
  });

  it("keeps ⭐ Améliorer on the brief after a replay and after « Bon retour », while below ⭐⭐⭐", async () => {
    step1Passed();
    await screen("advance");
    await screen("freeze-apply");
    const p = loadProgress()!;
    p.steps[2] = { ...p.steps[2], status: "passed", stars: 1 };
    saveProgress(p);
    await screen("replay-plan");
    const replayed = await screen("replay-apply");
    expect(replayed.screen).toBe("brief");
    expect(replayed.panel.buttons).toContainEqual({ label: "⭐ Améliorer", hotkey: "a", run: { tool: ["screen", "improve"] } });
    const hotkeys = replayed.panel.buttons.map((b) => b.hotkey);
    expect(new Set(hotkeys).size).toBe(hotkeys.length);
    const back = await screen("state");
    expect(back.panel.note).toContain("Bon retour");
    expect(buttons(back)).toContain("⭐ Améliorer");
    const improve = await screen("screen", "improve");
    expect(buttons(improve)).not.toContain("⭐ Améliorer");
    expect(improve.panel.buttons).toContainEqual({ label: "↩️ Retour", hotkey: "r", run: { tool: ["screen", "current"] } });
    expect((await screen("screen", "current")).screen).toBe("brief");

    const best = loadProgress()!;
    best.steps[2].stars = 3;
    saveProgress(best);
    expect(buttons(await screen("state"))).not.toContain("⭐ Améliorer");
  });

  it("is not offered before the freeze, nor after a rescue", async () => {
    step1Passed();
    await screen("advance");
    await expect(run(["replay-plan"])).rejects.toThrow(/rien à rejouer/);
    await screen("freeze-apply");
    const p = loadProgress()!;
    p.steps[2].rescued = true;
    p.steps[2].status = "passed";
    saveProgress(p);
    expect(buttons(await screen("screen", "menu"))).not.toContain("🔄 Rejouer T1");
  });

  it("maps the three actions to tool commands", () => {
    expect(argvOf("freeze-apply")).toEqual(["freeze-apply"]);
    expect(argvOf("replay-plan")).toEqual(["replay-plan"]);
    expect(buttonOf({ key: "A", label: "✅ Vas-y", description: "", action: "replay-apply" })).toEqual({ label: "✅ Vas-y", hotkey: "o", run: { tool: ["replay-apply"] } });
  });
});
