import { spawnSync } from "node:child_process";
import { cpSync, readdirSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyRescue, planRescue } from "../tools/rescue";
import { gitSandbox } from "../tools/testkit";
import { archiveBase } from "./04";
import { runGate } from "./run";

const git = (sandbox: string, ...args: string[]) =>
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: sandbox, encoding: "utf8" });

const SLUG = "t1-list-environment-deploys";

/**
 * Steps 1 to 3 rescued for `dp` and frozen as the dojo does (`dojo: plan T1`,
 * `dojo: implement T1`, `dojo: review T1`), then step 4 rescued: the reference archive.
 */
function rescued(): { sandbox: string; archived: string } {
  const sandbox = gitSandbox();
  for (const [step, phase] of [[1, "plan"], [2, "implement"], [3, "review"]] as const) {
    applyRescue(planRescue({ step, prefix: "dp", sandbox, contentRoot: "." }));
    git(sandbox, "commit", "-q", "--allow-empty", "-m", `dojo: ${phase} T1`);
  }
  applyRescue(planRescue({ step: 4, prefix: "dp", sandbox, contentRoot: "." }));
  const name = readdirSync(join(sandbox, ".sdd/archive")).find((n) => n.includes("-t1-"))!;
  return { sandbox, archived: `.sdd/archive/${name}` };
}

const commitAll = (sandbox: string, msg: string) => {
  git(sandbox, "add", "-A");
  git(sandbox, "commit", "-q", "-m", msg);
};

async function checks(sandbox: string) {
  const result = await runGate(4, sandbox, "dp");
  if ("error" in result) throw new Error(result.error);
  return result;
}
const failed = async (sandbox: string) => (await checks(sandbox)).checks.filter((c) => !c.ok);

describe("gate 04", { timeout: 60_000 }, () => {
  it("passes on step 4 rescued for dp", async () => {
    const { sandbox, archived } = rescued();
    const result = await checks(sandbox);
    expect(result.checks.map((c) => c.id)).toEqual(["skill", "left", "archived", "committed", "clean"]);
    expect(result.checks.filter((c) => !c.ok)).toEqual([]);
    expect(result.checks.find((c) => c.id === "archived")?.msg).toBe(`${archived}/`);
    expect(result.checks.find((c) => c.id === "committed")?.msg).toBe("1 commit(s) depuis « dojo: review T1 »");
  });

  it("passes without notes.md and without .sdd/specs/", async () => {
    const { sandbox, archived } = rescued();
    rmSync(join(sandbox, archived, "notes.md"));
    rmSync(join(sandbox, ".sdd/specs"), { recursive: true });
    commitAll(sandbox, "archive without notes nor spec");
    expect(await failed(sandbox)).toEqual([]);
  });

  it("fails skill when the description is missing", async () => {
    const { sandbox } = rescued();
    writeFileSync(join(sandbox, ".claude/skills/dp-archive/SKILL.md"), "---\nname: dp-archive\n---\n# Archive\n");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["skill"]);
    expect(result[0].msg).toMatch(/description/);
  });

  it("fails left when the folder was copied, not moved", async () => {
    const { sandbox, archived } = rescued();
    cpSync(join(sandbox, archived), join(sandbox, ".sdd/changes", SLUG), { recursive: true });
    commitAll(sandbox, "copy back");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["left"]);
    expect(result[0].msg).toContain(`.sdd/changes/${SLUG}/`);
  });

  it("fails archived without a date in the name, and shows the expected one", async () => {
    const { sandbox, archived } = rescued();
    git(sandbox, "mv", archived, `.sdd/archive/${SLUG}`);
    commitAll(sandbox, "undated");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["archived"]);
    expect(result[0].msg).toContain(`<AAAA-MM-JJ>-${SLUG}`);
  });

  it("fails archived on an impossible date", async () => {
    const { sandbox, archived } = rescued();
    git(sandbox, "mv", archived, `.sdd/archive/2026-13-40-${SLUG}`);
    commitAll(sandbox, "bad date");
    expect((await failed(sandbox)).map((c) => c.id)).toEqual(["archived"]);
  });

  it("fails archived when the slug changed, naming both", async () => {
    const { sandbox, archived } = rescued();
    git(sandbox, "mv", archived, ".sdd/archive/2026-11-04-t1-deploys");
    commitAll(sandbox, "renamed");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["archived"]);
    expect(result[0].msg).toContain("« deploys »");
    expect(result[0].msg).toContain(SLUG);
  });

  it("fails archived when spec-delta.md is missing", async () => {
    const { sandbox, archived } = rescued();
    git(sandbox, "rm", "-q", `${archived}/spec-delta.md`);
    commitAll(sandbox, "lost the delta");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["archived"]);
    expect(result[0].msg).toContain("spec-delta.md");
  });

  it("fails committed when the folder was moved with mv and nothing was committed", async () => {
    const { sandbox, archived } = rescued();
    git(sandbox, "reset", "-q", "--hard", "HEAD~1"); // back to dojo: review T1
    spawnSync("mkdir", ["-p", ".sdd/archive"], { cwd: sandbox });
    spawnSync("mv", [`.sdd/changes/${SLUG}`, archived], { cwd: sandbox });
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["committed", "clean"]);
    expect(result[0].msg).toMatch(/commit/);
  });

  it("fails clean on a leftover edit, and lists it", async () => {
    const { sandbox } = rescued();
    appendFileSync(join(sandbox, "package.json"), "\n");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["clean"]);
    expect(result[0].msg).toContain("package.json");
  });

  it("counts commits from dojo: review T1, else implement, else plan, else the root", () => {
    const sandbox = gitSandbox();
    expect(archiveBase(sandbox).subject).toBeNull();
    for (const phase of ["plan", "implement", "review"]) {
      git(sandbox, "commit", "-q", "--allow-empty", "-m", `dojo: ${phase} T1`);
      expect(archiveBase(sandbox).subject).toBe(`dojo: ${phase} T1`);
    }
  });
});
