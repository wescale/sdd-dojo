import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gitSandbox, write } from "../../tools/testkit";
import { freezeSubject, frozenCommit, implementOk, npmTestProblem, phaseBase, planCommit, planSubject, rootCommit, workFindings } from "./implement";

const git = (sandbox: string, ...args: string[]) =>
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: sandbox, encoding: "utf8" }).stdout.trim();
const commit = (sandbox: string, msg: string) => {
  git(sandbox, "add", "-A");
  git(sandbox, "commit", "-q", "--allow-empty", "-m", msg);
  return git(sandbox, "rev-parse", "HEAD");
};

const PLAN = ".sdd/changes/t1-x";
const tasks = (...boxes: boolean[]) => boxes.map((b, i) => `- [${b ? "x" : " "}] Task ${i + 1}. \`npm test\``).join("\n") + "\n";

/** The template with a T1 plan committed as `dojo: plan T1`. */
function planned(): { sandbox: string; base: string; folder: string } {
  const sandbox = gitSandbox();
  write(sandbox, { [`${PLAN}/tasks.md`]: tasks(false, false) });
  return { sandbox, base: commit(sandbox, "dojo: plan T1"), folder: join(sandbox, PLAN) };
}

describe("planCommit", () => {
  it("finds the newest dojo: plan commit of the ticket", () => {
    const { sandbox, base } = planned();
    commit(sandbox, "feat(t1): work");
    expect(planCommit(sandbox, "T1")).toBe(base);
    expect(planCommit(sandbox, "t1")).toBe(base);
    const again = commit(sandbox, "dojo: plan T1");
    expect(planCommit(sandbox, "T1")).toBe(again);
  });

  it("falls back on the root commit without a freeze, and is null outside git", () => {
    const sandbox = gitSandbox();
    const root = git(sandbox, "rev-parse", "HEAD");
    commit(sandbox, "dojo: plan T2");
    expect(planCommit(sandbox, "T1")).toBe(root);
    expect(planCommit(mkdtempSync(join(tmpdir(), "no-git-")), "T1")).toBeNull();
  });
});

describe("phaseBase", () => {
  it("takes the newest phase found first: review, then implement, then plan, then the root", () => {
    const sandbox = gitSandbox();
    const root = git(sandbox, "rev-parse", "HEAD");
    const phases = ["review", "implement", "plan"];
    expect(phaseBase(sandbox, "T1", phases)).toEqual({ sha: root, subject: null });
    const plan = commit(sandbox, "dojo: plan T1");
    expect(phaseBase(sandbox, "T1", phases)).toEqual({ sha: plan, subject: "dojo: plan T1" });
    const implemented = commit(sandbox, "dojo: implement T1");
    expect(phaseBase(sandbox, "T1", phases)).toEqual({ sha: implemented, subject: "dojo: implement T1" });
    const reviewed = commit(sandbox, "dojo: review T1");
    commit(sandbox, "dojo: plan T1");
    expect(phaseBase(sandbox, "t1", phases)).toEqual({ sha: reviewed, subject: "dojo: review T1" });
  });
});

describe("freeze subjects", () => {
  it("names the phase of the step before", () => {
    expect(freezeSubject("plan", "t1")).toBe("dojo: plan T1");
    expect(freezeSubject("implement", "T1")).toBe("dojo: implement T1");
    expect(planSubject("T1")).toBe("dojo: plan T1");
  });

  it("finds the newest commit of a subject, without the root fallback", () => {
    const { sandbox, base } = planned();
    expect(frozenCommit(sandbox, "dojo: implement T1")).toBeNull();
    const implemented = commit(sandbox, "dojo: implement T1");
    expect(frozenCommit(sandbox, "dojo: implement T1")).toBe(implemented);
    expect(frozenCommit(sandbox, "dojo: plan T1")).toBe(base);
    expect(planCommit(sandbox, "T1")).toBe(base);
    expect(rootCommit(sandbox)).not.toBe(base);
    expect(frozenCommit(mkdtempSync(join(tmpdir(), "no-git-")), "dojo: plan T1")).toBeNull();
  });
});

describe("workFindings", () => {
  it("reports unticked boxes with their line", () => {
    const { sandbox, base, folder } = planned();
    writeFileSync(join(folder, "tasks.md"), tasks(true, false));
    const f = workFindings(sandbox, folder, base);
    expect(f.tasks.count).toBe(2);
    expect(f.tasks.unticked.map((t) => t.line)).toEqual([2]);
    expect(implementOk.ticked(f)).toBe(false);
    writeFileSync(join(folder, "tasks.md"), tasks(true, true));
    expect(implementOk.ticked(workFindings(sandbox, folder, base))).toBe(true);
  });

  it("an empty tasks.md is not ticked", () => {
    const { sandbox, base, folder } = planned();
    writeFileSync(join(folder, "tasks.md"), "# Tasks\n");
    expect(implementOk.ticked(workFindings(sandbox, folder, base))).toBe(false);
  });

  it("sees test files changed since the base, tracked or untracked, committed or not", () => {
    const { sandbox, base, folder } = planned();
    expect(workFindings(sandbox, folder, base).testsChanged).toEqual([]);
    write(sandbox, { "tests/new.test.ts": "// new\n" });
    expect(workFindings(sandbox, folder, base).testsChanged).toEqual(["tests/new.test.ts"]);
    commit(sandbox, "feat: tests");
    writeFileSync(join(sandbox, "tests/deploys.test.ts"), "// edited\n");
    expect(workFindings(sandbox, folder, base).testsChanged).toEqual(["tests/deploys.test.ts", "tests/new.test.ts"]);
  });

  it("lists dirty files, not folders, and skips .mine/ and ignored paths", () => {
    const { sandbox, base, folder } = planned();
    write(sandbox, {
      "src/routes/new/env.ts": "x\n",
      ".mine/step-1/src/app.ts": "x\n",
      ".claude/skills/dp-implement/SKILL.md": "---\nname: dp-implement\n---\n",
      "coverage/index.html": "x\n",
    });
    writeFileSync(join(sandbox, "src/app.ts"), "// edited\n");
    const f = workFindings(sandbox, folder, base);
    expect(f.dirty).toEqual(["src/app.ts", "src/routes/new/env.ts"]);
    expect(implementOk.clean(f)).toBe(false);
    commit(sandbox, "feat: work");
    expect(workFindings(sandbox, folder, base).dirty).toEqual([]);
  });

  it("counts the commits after the base", () => {
    const { sandbox, base, folder } = planned();
    expect(implementOk.committed(workFindings(sandbox, folder, base))).toBe(false);
    commit(sandbox, "feat: one");
    commit(sandbox, "feat: two");
    expect(workFindings(sandbox, folder, base).commits).toBe(2);
  });
});

describe("npmTestProblem", () => {
  it("refuses skipped tests and a changed test script", () => {
    expect(npmTestProblem("30 passed | 27 skipped (57)", "vitest run", "vitest run")).toMatch(/skipped/);
    expect(npmTestProblem("30 passed | 1 todo (31)", "vitest run", "vitest run")).toMatch(/todo/);
    expect(npmTestProblem("30 passed (30)", "vitest run tests/limit.test.ts", "vitest run")).toMatch(/test script/);
    expect(npmTestProblem("30 passed (30)", "vitest run", "vitest run")).toBeNull();
  });
});
