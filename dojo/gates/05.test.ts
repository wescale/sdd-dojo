import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyRescue, planRescue } from "../tools/rescue";
import { gitSandbox } from "../tools/testkit";
import { runGate } from "./run";

const git = (sandbox: string, ...args: string[]) =>
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: sandbox, encoding: "utf8" });

/** The template with step 5 rescued for `dp`: the reference plan skill and the T2 plan. */
function rescued(): { sandbox: string; folder: string } {
  const sandbox = gitSandbox();
  applyRescue(planRescue({ step: 5, prefix: "dp", sandbox, contentRoot: "." }));
  const name = readdirSync(join(sandbox, ".sdd/changes")).find((n) => n.startsWith("t2-"))!;
  return { sandbox, folder: join(sandbox, ".sdd/changes", name) };
}

const edit = (file: string, change: (text: string) => string) => writeFileSync(file, change(readFileSync(file, "utf8")));

async function checks(sandbox: string) {
  const result = await runGate(5, sandbox, "dp");
  if ("error" in result) throw new Error(result.error);
  return result;
}

describe("gate 05", () => {
  it("passes on the rescued step 5 state for dp, with gate 01's eight checks", async () => {
    const result = await checks(rescued().sandbox);
    expect(result.checks.map((c) => c.id)).toEqual(["skill", "change", "files", "needs-your-call", "domain", "scenarios", "tasks", "paths"]);
    expect(result.checks.filter((c) => !c.ok)).toEqual([]);
    expect(result.checks[1].msg).toMatch(/^\.sdd\/changes\/t2-/);
    expect(result.verdict).toBe("PASS");
  });

  it("passes when release-notes is no longer [OPEN]: the blind spot is ⭐⭐, not the gate", async () => {
    const { sandbox, folder } = rescued();
    const proposal = join(folder, "proposal.md");
    edit(proposal, (t) => t.replace("- [OPEN] `scripts/release-notes.ts", "- [DECIDED] `scripts/release-notes.ts"));
    expect(readFileSync(proposal, "utf8")).toContain("- [DECIDED] `scripts/release-notes.ts");
    expect((await checks(sandbox)).verdict).toBe("PASS");
  });

  it("passes when the T2 folder is untracked", async () => {
    const { sandbox, folder } = rescued();
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", "everything");
    git(sandbox, "rm", "-r", "-q", "--cached", folder);
    git(sandbox, "commit", "-q", "-m", "untrack T2");
    expect(git(sandbox, "ls-files", "--", folder).stdout).toBe("");
    expect((await checks(sandbox)).verdict).toBe("PASS");
  });

  it("fails `change` when nothing was planned for T2, telling to run the plan on T2", async () => {
    const { sandbox, folder } = rescued();
    rmSync(folder, { recursive: true });
    const result = await checks(sandbox);
    expect(result.checks.map((c) => [c.id, c.ok])).toEqual([["skill", true], ["change", false]]);
    expect(result.checks[1].msg).toBe("aucun dossier .sdd/changes/t2-* : lance /dp-plan T2");
  });
});
