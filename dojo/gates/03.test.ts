import { spawnSync } from "node:child_process";
import { appendFileSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyRescue, planRescue } from "../tools/rescue";
import { dojoDir, gitSandbox } from "../tools/testkit";
import { reviewBase } from "./03";
import { runGate } from "./run";

const git = (sandbox: string, ...args: string[]) =>
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: sandbox, encoding: "utf8" });

/**
 * Steps 1 and 2 rescued for `dp` and frozen as the dojo does (`dojo: plan T1`, then
 * `dojo: implement T1`), then step 3 rescued: the reference review result, with the template's
 * node_modules linked in (and kept out of git).
 */
function rescued(): { sandbox: string; folder: string } {
  const sandbox = gitSandbox();
  symlinkSync(join(dojoDir, "sandbox-template/node_modules"), join(sandbox, "node_modules"));
  appendFileSync(join(sandbox, ".git/info/exclude"), "node_modules\n");
  applyRescue(planRescue({ step: 1, prefix: "dp", sandbox, contentRoot: "." }));
  git(sandbox, "commit", "-q", "--allow-empty", "-m", "dojo: plan T1");
  applyRescue(planRescue({ step: 2, prefix: "dp", sandbox, contentRoot: "." }));
  git(sandbox, "commit", "-q", "--allow-empty", "-m", "dojo: implement T1");
  applyRescue(planRescue({ step: 3, prefix: "dp", sandbox, contentRoot: "." }));
  const name = readdirSync(join(sandbox, ".sdd/changes")).find((n) => n.startsWith("t1-"))!;
  return { sandbox, folder: join(sandbox, ".sdd/changes", name) };
}

const edit = (file: string, change: (text: string) => string) => writeFileSync(file, change(readFileSync(file, "utf8")));
const commitAll = (sandbox: string, msg: string) => {
  git(sandbox, "add", "-A");
  git(sandbox, "commit", "-q", "-m", msg);
};

async function checks(sandbox: string) {
  const result = await runGate(3, sandbox, "dp");
  if ("error" in result) throw new Error(result.error);
  return result;
}
const failed = async (sandbox: string) => (await checks(sandbox)).checks.filter((c) => !c.ok);
/** The last `## Pass` block of the reference review, without its heading. */
const lastPassOnly = (text: string) => text.slice(text.lastIndexOf("## Pass")).replace(/^## Pass \d+\n/, "# T1 — review\n");

describe("gate 03", { timeout: 60_000 }, () => {
  it("passes on step 3 rescued for dp", async () => {
    const { sandbox } = rescued();
    const result = await checks(sandbox);
    expect(result.checks.map((c) => c.id)).toEqual(["skill", "change", "review", "review-1", "review-2", "npm-test", "acceptance", "committed", "clean"]);
    expect(result.checks.filter((c) => !c.ok)).toEqual([]);
    expect(result.checks.find((c) => c.id === "committed")?.msg).toBe("1 commit(s) depuis « dojo: implement T1 »");
  });

  it("passes without notes.md, without ## Pass headings, and with an inline review and no agent file", async () => {
    const { sandbox, folder } = rescued();
    rmSync(join(folder, "notes.md"));
    edit(join(folder, "review.md"), lastPassOnly);
    rmSync(join(sandbox, ".claude/agents"), { recursive: true });
    edit(join(sandbox, ".claude/skills/dp-review/SKILL.md"), (t) => t.replaceAll("dp-reviewer", "yourself"));
    commitAll(sandbox, "review(t1): single inline review");
    const result = await checks(sandbox);
    expect(result.checks.filter((c) => !c.ok)).toEqual([]);
    expect(result.checks.map((c) => c.id)).toContain("review-1");
    expect(result.checks.map((c) => c.id)).not.toContain("review-2");
    expect(result.checks.find((c) => c.id === "review")?.msg).toMatch(/: une revue$/);
  });

  it("stops after the change check on the template", async () => {
    const result = await checks(gitSandbox());
    expect(result.checks.map((c) => [c.id, c.ok])).toEqual([["skill", false], ["change", false]]);
  });

  it("names the expected skill when the frontmatter has no description", async () => {
    const { sandbox } = rescued();
    edit(join(sandbox, ".claude/skills/dp-review/SKILL.md"), (t) => t.replace(/^description: .*$/m, "description:"));
    expect(await failed(sandbox)).toEqual([{ id: "skill", ok: false, msg: "le frontmatter n'a pas de description" }]);
  });

  it("stops after the review check when review.md is missing, or its passes start at 2", async () => {
    const { sandbox, folder } = rescued();
    rmSync(join(folder, "review.md"));
    commitAll(sandbox, "drop review");
    expect((await checks(sandbox)).checks.map((c) => [c.id, c.ok]).slice(2)).toEqual([["review", false]]);

    const renumbered = rescued();
    edit(join(renumbered.folder, "review.md"), (t) => t.replace("## Pass 2", "## Pass 3").replace("## Pass 1", "## Pass 2"));
    commitAll(renumbered.sandbox, "renumber");
    const review = (await failed(renumbered.sandbox)).find((c) => c.id === "review");
    expect(review?.msg).toBe("les blocs ## Pass de review.md sont numérotés 2, 3 : ils doivent partir de 1, dans l'ordre");
  });

  it("names a scenario without a verdict", async () => {
    const { sandbox, folder } = rescued();
    edit(join(folder, "review.md"), (t) => {
      const at = t.lastIndexOf("| Unknown environment returns 404 | OK |");
      return t.slice(0, at) + t.slice(at).replace("| Unknown environment returns 404 | OK |\n", "");
    });
    commitAll(sandbox, "drop a verdict");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["review-2"]);
    expect(result[0].msg).toContain("« Unknown environment returns 404 »");
  });

  it("quotes a finding citing a notes.md that does not exist", async () => {
    const { sandbox, folder } = rescued();
    rmSync(join(folder, "notes.md"));
    const rel = `.sdd/changes/${folder.split("/").pop()}/notes.md`;
    edit(join(folder, "review.md"), (t) => t.replace(/\n## Pass 2[^]*$/, "").replace("- [IMPT] src/store/catalog-store.ts:49", `- [IMPT] ${rel} — the deviation is not recorded\n- [IMPT] src/store/catalog-store.ts:49`));
    commitAll(sandbox, "cite notes");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["review-1"]);
    expect(result[0].msg).toContain(`« ${rel}`.slice(0, 42));
    expect(result[0].msg).toContain("un notes.md absent ne compte pas");
  });

  it("fails committed and clean, naming review.md, when the review is not committed", async () => {
    const { sandbox, folder } = rescued();
    git(sandbox, "rm", "-q", "--cached", join(folder, "review.md"));
    git(sandbox, "commit", "-q", "-m", "untrack review");
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["committed", "clean"]);
    expect(result[1].msg).toMatch(/review\.md/);
  });

  it("names the failing acceptance test, never its code, when ?limit=0 returns 200", async () => {
    const { sandbox } = rescued();
    edit(join(sandbox, "src/routes/deploys.ts"), (t) => t.replace("/^[1-9][0-9]*$/", "/^[0-9]+$/"));
    commitAll(sandbox, "review fix gone wrong");
    const acceptance = (await failed(sandbox)).find((c) => c.id === "acceptance");
    expect(acceptance?.msg).toMatch(/^suite d'acceptation de T1 : \d+\/14 en échec : « .+ »$/);
    expect(acceptance?.msg).not.toContain("expect(");
  });

  it("counts commits from dojo: implement T1, else dojo: plan T1, else the root", () => {
    const sandbox = gitSandbox();
    expect(reviewBase(sandbox).subject).toBeNull();
    git(sandbox, "commit", "-q", "--allow-empty", "-m", "dojo: plan T1");
    expect(reviewBase(sandbox).subject).toBe("dojo: plan T1");
    git(sandbox, "commit", "-q", "--allow-empty", "-m", "dojo: implement T1");
    expect(reviewBase(sandbox).subject).toBe("dojo: implement T1");
  });

  it("fails committed when the work is squashed into the freeze commit", async () => {
    const { sandbox } = rescued();
    git(sandbox, "reset", "-q", "--soft", "HEAD~1");
    git(sandbox, "commit", "-q", "--amend", "-m", "dojo: implement T1");
    expect((await failed(sandbox)).map((c) => c.id)).toEqual(["committed"]);
  });
});
