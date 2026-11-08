import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { walk } from "../gates/lib/files";
import { run } from "./dojo";
import { runGate } from "../gates/run";
import { loadProgress, progressFile, saveProgress } from "./progress";
import { applyRescue, planRescue } from "./rescue";
import { writeExclude } from "./setup";
import { dojoDir, freshStateDir, gitSandbox, passingDemoSandbox, write } from "./testkit";

const solutions = join(dojoDir, "solutions");
const git = (sandbox: string, ...args: string[]) => spawnSync("git", args, { cwd: sandbox, encoding: "utf8" }).stdout;
/** Every file under the sandbox except .git and node_modules, with its content. */
const snapshot = (sandbox: string) =>
  Object.fromEntries(walk(sandbox, [".git", "node_modules"]).map((f) => [relative(sandbox, f), readFileSync(f, "utf8")]));

/** A sandbox where the participant built their own plan skill and planned T1 their way. */
function participant(): string {
  const sandbox = gitSandbox();
  write(sandbox, {
    ".claude/skills/dp-plan/SKILL.md": "---\nname: dp-plan\ndescription: my plan\n---\nMy own rules.\n",
    ".sdd/changes/t1-mine/tasks.md": "- [ ] my task\n",
  });
  return sandbox;
}

describe("rescue on the real reference factory", () => {
  it("plans without changing anything", () => {
    const sandbox = participant();
    const before = snapshot(sandbox);
    const plan = planRescue({ step: 5, prefix: "dp", sandbox, contentRoot: "." });
    expect(plan.moved).toEqual([".claude/skills/dp-plan"]);
    expect(plan.remove).toContain(".sdd/changes/t1-mine/tasks.md");
    expect(snapshot(sandbox)).toEqual(before);
    expect(existsSync(join(sandbox, ".mine"))).toBe(false);
  });

  it("installs steps 1 to 5 under the prefix and applies the step-5 state", () => {
    const sandbox = participant();
    const plan = planRescue({ step: 5, prefix: "dp", sandbox, contentRoot: "." });
    applyRescue(plan);
    expect(existsSync(join(sandbox, ".claude/agents/dp-blindspot.md"))).toBe(true);
    const override = readFileSync(join(solutions, "overrides/step-5/skills/ref-plan/SKILL.md"), "utf8").replaceAll("ref-", "dp-");
    expect(readFileSync(join(sandbox, ".claude/skills/dp-plan/SKILL.md"), "utf8")).toBe(override);
    const installed = walk(join(sandbox, ".claude"));
    expect(installed.map((f) => relative(sandbox, f)).filter((f) => f.includes("ref-"))).toEqual([]);
    expect(installed.filter((f) => readFileSync(f, "utf8").includes("ref-"))).toEqual([]);
    // The snapshot is in place: every state file, nothing else outside .claude/.
    const state = snapshot(join(solutions, "states/step-5"));
    const after = snapshot(sandbox);
    for (const [path, content] of Object.entries(state)) expect(after[path], path).toBe(content);
    expect(Object.keys(after).filter((p) => !p.startsWith(".claude/") && !p.startsWith(".mine/") && !(p in state))).toEqual([]);
  });

  it("keeps the participant's files under .mine/ and commits a clean tree", () => {
    const sandbox = participant();
    applyRescue(planRescue({ step: 5, prefix: "dp", sandbox, contentRoot: "." }));
    expect(readFileSync(join(sandbox, ".mine/step-5/.claude/skills/dp-plan/SKILL.md"), "utf8")).toContain("My own rules.");
    expect(readFileSync(join(sandbox, ".mine/step-5/.sdd/changes/t1-mine/tasks.md"), "utf8")).toBe("- [ ] my task\n");
    expect(existsSync(join(sandbox, ".sdd/changes/t1-mine"))).toBe(false);
    expect(git(sandbox, "status", "--porcelain")).toBe("");
    expect(git(sandbox, "log", "-1", "--format=%s %an")).toBe("dojo: rescue step 5 dp\n");
    expect(readFileSync(join(sandbox, ".git/info/exclude"), "utf8")).toMatch(/^\.mine\/$/m);
    expect(git(sandbox, "show", "--stat", "--format=", "HEAD")).not.toContain(".mine");
  });

  it("leaves the .gitkeep placeholder at the sandbox root", () => {
    const sandbox = participant();
    write(sandbox, { ".gitkeep": "" });
    writeExclude(sandbox);
    const plan = planRescue({ step: 5, prefix: "dp", sandbox, contentRoot: "." });
    expect(plan.remove).not.toContain(".gitkeep");
    applyRescue(plan);
    expect(existsSync(join(sandbox, ".gitkeep"))).toBe(true);
    expect(existsSync(join(sandbox, ".mine/step-5/.gitkeep"))).toBe(false);
    expect(git(sandbox, "status", "--porcelain")).toBe("");
  });

  it("keeps a step-1 skill outside .claude/, so it is not loaded as a skill", () => {
    const sandbox = participant();
    applyRescue(planRescue({ step: 1, prefix: "dp", sandbox, contentRoot: "." }));
    expect(existsSync(join(sandbox, ".mine/step-1/.claude/skills/dp-plan/SKILL.md"))).toBe(true);
    expect(walk(join(sandbox, ".claude/skills")).map((f) => relative(sandbox, f))).toEqual([".claude/skills/dp-plan/SKILL.md"]);
    expect(existsSync(join(sandbox, ".claude/agents/dp-blindspot.md"))).toBe(false);
  });

  it("does not set aside a component that is already the reference", () => {
    const sandbox = participant();
    applyRescue(planRescue({ step: 1, prefix: "dp", sandbox, contentRoot: "." }));
    const again = planRescue({ step: 2, prefix: "dp", sandbox, contentRoot: "." });
    expect(again.moved).toEqual([]);
    expect(again.mineDir).toBe(".mine/step-2");
  });
});

describe("rescue through the dojo tool", () => {
  beforeEach(() => freshStateDir());

  it("changes nothing when the participant declines after the plan", async () => {
    const sandbox = participant();
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp", "--sandbox", relative(dojoDir, sandbox)]);
    const before = [snapshot(sandbox), readFileSync(progressFile(), "utf8")];
    const plan = (await run(["rescue-plan"])) as { text: string; menu: { options: { action: string }[] } };
    expect(plan.text).toContain("Voici ce que je vais faire");
    expect(plan.menu.options.map((o) => o.action)).toEqual(["rescue-apply", "back"]);
    expect([snapshot(sandbox), readFileSync(progressFile(), "utf8")]).toEqual(before);
  });

  it("drops an already-passed step to one fixed star, passes the gate and shows the note", async () => {
    const sandbox = passingDemoSandbox();
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp", "--sandbox", relative(dojoDir, sandbox)]);
    const p = loadProgress()!;
    Object.assign(p.steps[99], { status: "passed", stars: 2 });
    saveProgress(p);
    const done = (await run(["rescue-apply"])) as { screen: string; text: string };
    expect(done.screen).toBe("rescue-done");
    expect(done.text).toContain("dp-note lit backlog");
    expect(loadProgress()?.steps[99]).toMatchObject({ status: "passed", rescued: true, stars: 1 });
    expect(await runGate(99, sandbox, "dp", "fixtures/demo")).toMatchObject({ verdict: "PASS" });
    expect(git(sandbox, "status", "--porcelain")).toBe("");
    await expect(run(["rescue-plan"])).rejects.toThrow(/sauvée/);
  });
});
