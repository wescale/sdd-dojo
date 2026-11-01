import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyRescue, planRescue } from "../tools/rescue";
import { dojoDir, gitSandbox } from "../tools/testkit";
import { runGate } from "./run";

const git = (sandbox: string, ...args: string[]) =>
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: sandbox, encoding: "utf8" });

/**
 * Step 1 rescued for `dp`, its plan frozen as `dojo: plan T1`, then step 2 rescued: the reference
 * implement result, with the template's node_modules linked in (and kept out of git).
 */
function rescued(): { sandbox: string; folder: string } {
  const sandbox = gitSandbox();
  symlinkSync(join(dojoDir, "sandbox-template/node_modules"), join(sandbox, "node_modules"));
  appendFileSync(join(sandbox, ".git/info/exclude"), "node_modules\n");
  applyRescue(planRescue({ step: 1, prefix: "dp", sandbox, contentRoot: "." }));
  git(sandbox, "commit", "-q", "--allow-empty", "-m", "dojo: plan T1");
  applyRescue(planRescue({ step: 2, prefix: "dp", sandbox, contentRoot: "." }));
  const name = readdirSync(join(sandbox, ".sdd/changes")).find((n) => n.startsWith("t1-"))!;
  return { sandbox, folder: join(sandbox, ".sdd/changes", name) };
}

const edit = (file: string, change: (text: string) => string) => writeFileSync(file, change(readFileSync(file, "utf8")));
const commitAll = (sandbox: string, msg: string) => {
  git(sandbox, "add", "-A");
  git(sandbox, "commit", "-q", "-m", msg);
};

async function checks(sandbox: string) {
  const result = await runGate(2, sandbox, "dp");
  if ("error" in result) throw new Error(result.error);
  return result;
}
const failed = async (sandbox: string) => (await checks(sandbox)).checks.filter((c) => !c.ok);

describe("gate 02", { timeout: 60_000 }, () => {
  it("passes on step 2 rescued for dp, and a skill edited after the commit keeps the tree clean", async () => {
    const { sandbox } = rescued();
    const result = await checks(sandbox);
    expect(result.checks.map((c) => c.id)).toEqual(["skill", "change", "ticked", "tests-changed", "npm-test", "acceptance", "committed", "clean"]);
    expect(result.checks.filter((c) => !c.ok)).toEqual([]);
    expect(result.verdict).toBe("PASS");

    edit(join(sandbox, ".claude/skills/dp-implement/SKILL.md"), (t) => `${t}\nOne more rule.\n`);
    expect((await checks(sandbox)).verdict).toBe("PASS");
  });

  it("stops after the change check on the template", async () => {
    const result = await checks(gitSandbox());
    expect(result.checks.map((c) => [c.id, c.ok])).toEqual([["skill", false], ["change", false]]);
  });

  it("names the expected skill when the frontmatter is wrong", async () => {
    const { sandbox } = rescued();
    edit(join(sandbox, ".claude/skills/dp-implement/SKILL.md"), (t) => t.replace(/^name: .*$/m, "name: implement"));
    expect(await failed(sandbox)).toEqual([{ id: "skill", ok: false, msg: "le frontmatter dit name: implement, attendu dp-implement" }]);
  });

  it("gives the line of an unticked box", async () => {
    const { sandbox, folder } = rescued();
    edit(join(folder, "tasks.md"), (t) => t.replace("- [x]", "- [ ]"));
    commitAll(sandbox, "untick");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["ticked"]);
    expect(result[0].msg).toMatch(/^case\(s\) non cochée\(s\) dans tasks\.md : ligne \d+ « /);
  });

  it("names the failing acceptance test, never its code, when ?limit=80 is clamped", async () => {
    const { sandbox } = rescued();
    edit(join(sandbox, "src/routes/deploys.ts"), (t) =>
      t.replace("if (!(limit <= MAX_LIST_LIMIT)) {", "if (Number.isNaN(limit)) {").replace("  return limit;", "  return Math.min(limit, MAX_LIST_LIMIT);"),
    );
    commitAll(sandbox, "clamp");
    const acceptance = (await failed(sandbox)).find((c) => c.id === "acceptance");
    expect(acceptance?.msg).toMatch(/^suite d'acceptation de T1 : \d+\/14 en échec : « .+ »$/);
    expect(acceptance?.msg).not.toContain("expect(");
  });

  it("fails tests-changed when tests/ is back to the plan commit", async () => {
    const { sandbox } = rescued();
    git(sandbox, "rm", "-rq", "tests/");
    git(sandbox, "checkout", "HEAD~1", "--", "tests/");
    commitAll(sandbox, "revert tests");
    expect((await failed(sandbox)).map((c) => c.id)).toContain("tests-changed");
  });

  it("names an uncommitted file, and ignores .mine/", async () => {
    const { sandbox } = rescued();
    cpSync(join(sandbox, "src"), join(sandbox, ".mine/step-9/src"), { recursive: true });
    edit(join(sandbox, "src/routes/deploys.ts"), (t) => `${t}\n// later\n`);
    expect(await failed(sandbox)).toEqual([{ id: "clean", ok: false, msg: "git status n'est pas propre : src/routes/deploys.ts" }]);
  });

  it("fails committed when nothing follows the plan commit", async () => {
    const { sandbox } = rescued();
    git(sandbox, "reset", "-q", "--soft", "HEAD~1");
    git(sandbox, "commit", "-q", "--amend", "-m", "dojo: plan T1");
    expect((await failed(sandbox)).map((c) => c.id)).toEqual(["tests-changed", "committed"]);
  });
});
