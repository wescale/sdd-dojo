import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { frozenCommit, planCommit } from "../gates/lib/implement";
import { applyFreeze, applyReplay, planFreeze, planReplay } from "./checkpoint";
import { gitSandbox, write } from "./testkit";

const git = (sandbox: string, ...args: string[]) =>
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: sandbox, encoding: "utf8" }).stdout.trim();
const status = (sandbox: string) => git(sandbox, "status", "--short", "--untracked-files=all");

const PLAN = ".sdd/changes/t1-x";
const SKILL = ".claude/skills/dp-implement/SKILL.md";

/** A fresh sandbox with an uncommitted T1 plan and a skill, as after step 1. */
function afterStep1(): string {
  const sandbox = gitSandbox();
  write(sandbox, {
    [`${PLAN}/tasks.md`]: "- [ ] Add the route. `npm test`\n- [ ] Run the suite. `npm test`\n",
    ".claude/skills/dp-plan/SKILL.md": "---\nname: dp-plan\n---\n",
  });
  return sandbox;
}

describe("freeze", () => {
  it("shows the commands, then commits the plan as the prefix, without the factory", () => {
    const sandbox = afterStep1();
    const plan = planFreeze({ sandbox, ticket: "T1", prefix: "dp" });
    expect(plan.ignoreAdd).toEqual([]);
    expect(plan.changes).toEqual([`?? ${PLAN}/tasks.md`]);
    expect(plan.commands).toEqual(["git add -A", 'git commit --allow-empty -m "dojo: plan T1"']);
    expect(git(sandbox, "rev-list", "--count", "HEAD")).toBe("1");

    const sha = applyFreeze(plan);
    expect(git(sandbox, "log", "-1", "--format=%s|%an")).toBe("dojo: plan T1|dp");
    expect(planCommit(sandbox, "T1")).toBe(sha);
    expect(status(sandbox)).toBe("");
    expect(git(sandbox, "ls-files", ".claude/skills")).toBe("");
  });

  it("commits even on a clean tree", () => {
    const sandbox = gitSandbox();
    const plan = planFreeze({ sandbox, ticket: "T1", prefix: "dp" });
    expect(plan.changes).toEqual([]);
    applyFreeze(plan);
    expect(git(sandbox, "rev-list", "--count", "HEAD")).toBe("2");
    expect(git(sandbox, "log", "-1", "--format=%s")).toBe("dojo: plan T1");
  });

  it("tops up an older sandbox's .gitignore and untracks a committed skill, keeping it on disk", () => {
    const sandbox = gitSandbox();
    writeFileSync(join(sandbox, ".gitignore"), "node_modules/");
    write(sandbox, { ".claude/skills/dp-plan/SKILL.md": "---\nname: dp-plan\n---\n" });
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", "old rescue with the skill");
    const plan = planFreeze({ sandbox, ticket: "T1", prefix: "dp" });
    expect(plan.ignoreAdd).toEqual([".claude/skills/", ".claude/agents/"]);
    expect(plan.untrack).toEqual([".claude/skills/dp-plan/SKILL.md"]);
    expect(plan.commands[0]).toBe("echo '.claude/skills/' >> .gitignore");
    applyFreeze(plan);
    expect(readFileSync(join(sandbox, ".gitignore"), "utf8")).toBe("node_modules/\n.claude/skills/\n.claude/agents/\n");
    expect(git(sandbox, "ls-files", ".claude/skills")).toBe("");
    expect(existsSync(join(sandbox, ".claude/skills/dp-plan/SKILL.md"))).toBe(true);
    expect(status(sandbox)).toBe("");
  });
});

describe("replay", () => {
  it("lists what goes, then resets to the plan commit, keeping the skill and .mine/", () => {
    const sandbox = afterStep1();
    const sha = applyFreeze(planFreeze({ sandbox, ticket: "T1", prefix: "dp" }));

    // A run of the skill: code, tests, ticks, a commit, then leftovers and an edited skill.
    write(sandbox, { "src/routes/environments.ts": "export {};\n", "tests/environments.test.ts": "// t\n" });
    writeFileSync(join(sandbox, PLAN, "tasks.md"), "- [x] Add the route. `npm test`\n- [x] Run the suite. `npm test`\n");
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", "feat(t1): route");
    write(sandbox, {
      "scratch.txt": "x\n",
      [SKILL]: "---\nname: dp-implement\ndescription: improved\n---\n",
      ".mine/step-1/notes.txt": "kept\n",
    });
    writeFileSync(join(sandbox, "src/app.ts"), "// edited\n");

    const plan = planReplay({ sandbox, ticket: "T1", commit: sha });
    expect(plan.deleted).toEqual(["scratch.txt"]);
    expect(plan.reverted).toEqual([`${PLAN}/tasks.md`, "src/app.ts", "src/routes/environments.ts", "tests/environments.test.ts"]);
    expect(plan.dropped).toBe(1);
    expect(plan.commands).toEqual([`git reset --hard ${sha.slice(0, 7)}`, "git clean -fd -e '*.mine/'"]);

    applyReplay(plan);
    expect(git(sandbox, "rev-parse", "HEAD")).toBe(sha);
    expect(status(sandbox)).toBe("?? .mine/step-1/notes.txt");
    expect(readFileSync(join(sandbox, PLAN, "tasks.md"), "utf8")).not.toContain("- [x]");
    expect(existsSync(join(sandbox, "src/routes/environments.ts"))).toBe(false);
    expect(existsSync(join(sandbox, "scratch.txt"))).toBe(false);
    expect(readFileSync(join(sandbox, SKILL), "utf8")).toContain("description: improved");
    expect(readFileSync(join(sandbox, ".mine/step-1/notes.txt"), "utf8")).toBe("kept\n");
  });

  it("refuses an unknown plan commit", () => {
    const sandbox = gitSandbox();
    expect(() => planReplay({ sandbox, ticket: "T1", commit: "0123456789abcdef0123456789abcdef01234567" })).toThrow(/introuvable/);
  });
});

describe("step 3: frozen at the implemented code", () => {
  it("commits dojo: implement T1, then replay drops the review and keeps the factory", () => {
    const sandbox = afterStep1();
    applyFreeze(planFreeze({ sandbox, ticket: "T1", prefix: "dp" }));
    // Step 2's run: code and ticks, committed; then the freeze before step 3's brief.
    write(sandbox, { "src/routes/environments.ts": "export {};\n" });
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", "feat(t1): route");
    const freeze = planFreeze({ sandbox, ticket: "T1", prefix: "dp", phase: "implement" });
    expect(freeze.subject).toBe("dojo: implement T1");
    expect(freeze.commands.at(-1)).toBe('git commit --allow-empty -m "dojo: implement T1"');
    const sha = applyFreeze(freeze);
    expect(git(sandbox, "log", "-1", "--format=%s|%an")).toBe("dojo: implement T1|dp");
    expect(frozenCommit(sandbox, "dojo: implement T1")).toBe(sha);

    // A review run: review.md and a fix, committed; the factory grows a review skill and an agent.
    write(sandbox, {
      [`${PLAN}/review.md`]: "## Pass 1\n",
      "src/routes/environments.ts": "export const fixed = 1;\n",
      ".claude/skills/dp-review/SKILL.md": "---\nname: dp-review\n---\n",
      ".claude/agents/dp-reviewer.md": "---\nname: dp-reviewer\n---\n",
    });
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", "review(t1): fixes");

    const replay = planReplay({ sandbox, ticket: "T1", commit: sha });
    expect(replay.reverted).toEqual([`${PLAN}/review.md`, "src/routes/environments.ts"]);
    applyReplay(replay);
    expect(existsSync(join(sandbox, PLAN, "review.md"))).toBe(false);
    expect(readFileSync(join(sandbox, "src/routes/environments.ts"), "utf8")).toBe("export {};\n");
    expect(existsSync(join(sandbox, ".claude/skills/dp-review/SKILL.md"))).toBe(true);
    expect(existsSync(join(sandbox, ".claude/agents/dp-reviewer.md"))).toBe(true);
    expect(planCommit(sandbox, "T1")).not.toBe(sha);
  });
});

describe("step 4: frozen at the review", () => {
  it("commits dojo: review T1, then replay brings the change back and keeps every skill", () => {
    const sandbox = afterStep1();
    applyFreeze(planFreeze({ sandbox, ticket: "T1", prefix: "dp" }));
    write(sandbox, { "src/routes/environments.ts": "export {};\n", [`${PLAN}/review.md`]: "## Pass 1\n" });
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", "review(t1): fixes");
    const freeze = planFreeze({ sandbox, ticket: "T1", prefix: "dp", phase: "review" });
    expect(freeze.subject).toBe("dojo: review T1");
    expect(freeze.commands.at(-1)).toBe('git commit --allow-empty -m "dojo: review T1"');
    const sha = applyFreeze(freeze);
    expect(frozenCommit(sandbox, "dojo: review T1")).toBe(sha);

    // An archive run: the folder moves, a living spec appears; the factory grows and dp-plan is edited.
    const archived = ".sdd/archive/2026-11-04-t1-x";
    git(sandbox, "mv", PLAN, archived);
    write(sandbox, {
      ".sdd/specs/deploys/spec.md": "# deploys\n",
      ".claude/skills/dp-archive/SKILL.md": "---\nname: dp-archive\n---\n",
      ".claude/skills/dp-plan/SKILL.md": "---\nname: dp-plan\n---\nRead .sdd/specs/ first.\n",
    });
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", "archive(t1): x");

    const replay = planReplay({ sandbox, ticket: "T1", commit: sha });
    expect(replay.deleted).toEqual([]); // the emptied .sdd/changes/ comes back with the reset
    applyReplay(replay);
    expect(existsSync(join(sandbox, PLAN, "tasks.md"))).toBe(true);
    expect(existsSync(join(sandbox, ".sdd/archive"))).toBe(false);
    expect(existsSync(join(sandbox, ".sdd/specs"))).toBe(false);
    expect(existsSync(join(sandbox, ".claude/skills/dp-archive/SKILL.md"))).toBe(true);
    expect(readFileSync(join(sandbox, ".claude/skills/dp-plan/SKILL.md"), "utf8")).toContain("Read .sdd/specs/ first.");
    expect(status(sandbox)).toBe("");
  });
});
