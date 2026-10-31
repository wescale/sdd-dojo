import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync, cpSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyRescue, planRescue } from "../tools/rescue";
import { gitSandbox } from "../tools/testkit";
import { runGate } from "./run";

/** The template with step 1 rescued for `dp`: the reference skill as dp-plan and the T1 plan. */
function rescued(): { sandbox: string; folder: string } {
  const sandbox = gitSandbox();
  applyRescue(planRescue({ step: 1, prefix: "dp", sandbox, contentRoot: "." }));
  const name = readdirSync(join(sandbox, ".sdd/changes")).find((n) => n.startsWith("t1-"))!;
  return { sandbox, folder: join(sandbox, ".sdd/changes", name) };
}

const edit = (file: string, change: (text: string) => string) => writeFileSync(file, change(readFileSync(file, "utf8")));

async function checks(sandbox: string) {
  const result = await runGate(1, sandbox, "dp");
  if ("error" in result) throw new Error(result.error);
  return result;
}
const failed = async (sandbox: string) => (await checks(sandbox)).checks.filter((c) => !c.ok);

describe("gate 01", () => {
  it("passes on the rescued step 1 state for dp", async () => {
    const result = await checks(rescued().sandbox);
    expect(result.checks.map((c) => c.id)).toEqual(["skill", "change", "files", "needs-your-call", "domain", "scenarios", "tasks", "paths"]);
    expect(result.checks.filter((c) => !c.ok)).toEqual([]);
    expect(result.verdict).toBe("PASS");
  });

  it("fails on the template, telling to run the plan", async () => {
    const result = await checks(gitSandbox());
    expect(result.checks.map((c) => [c.id, c.ok])).toEqual([["skill", false], ["change", false]]);
    expect(result.checks[1].msg).toBe("aucun dossier .sdd/changes/t1-* : lance /dp-plan T1");
  });

  it("names the expected skill when the frontmatter is wrong", async () => {
    const { sandbox } = rescued();
    edit(join(sandbox, ".claude/skills/dp-plan/SKILL.md"), (t) => t.replace(/^name: .*$/m, "name: plan"));
    expect(await failed(sandbox)).toEqual([{ id: "skill", ok: false, msg: "le frontmatter dit name: plan, attendu dp-plan" }]);
  });

  it("asks for a lowercase id", async () => {
    const { sandbox, folder } = rescued();
    renameSync(folder, join(sandbox, ".sdd/changes/T1-deploys-by-env"));
    const [change] = await failed(sandbox);
    expect(change).toMatchObject({ id: "change", msg: expect.stringContaining("l'id doit être en minuscules, t1-deploys-by-env") });
  });

  it("names both folders of two plans", async () => {
    const { sandbox, folder } = rescued();
    cpSync(folder, join(sandbox, ".sdd/changes/t1-other"), { recursive: true });
    const [change] = await failed(sandbox);
    expect(change.id).toBe("change");
    expect(change.msg).toContain("t1-list-environment-deploys");
    expect(change.msg).toContain("t1-other");
  });

  it("ignores the participant's files kept in .mine/", async () => {
    const { sandbox, folder } = rescued();
    cpSync(folder, join(sandbox, ".mine/step-1/.sdd/changes/t1-mine"), { recursive: true });
    expect((await checks(sandbox)).verdict).toBe("PASS");
  });

  it("reports missing plan files", async () => {
    const { sandbox, folder } = rescued();
    rmSync(join(folder, "spec-delta.md"));
    expect((await checks(sandbox)).checks.map((c) => c.id)).toEqual(["skill", "change", "files"]);
    expect((await failed(sandbox))[0].msg).toBe("il manque spec-delta.md");
  });

  it("quotes an unmarked item, allows [OPEN] and a lone « nothing to decide » line", async () => {
    const { sandbox, folder } = rescued();
    const proposal = join(folder, "proposal.md");
    const original = readFileSync(proposal, "utf8");
    edit(proposal, (t) => t.replace("- [DECIDED] Default `limit`", "- Default `limit`"));
    const [call] = await failed(sandbox);
    expect(call).toMatchObject({ id: "needs-your-call", msg: expect.stringContaining("« - Default `limit` is 10") });

    writeFileSync(proposal, original.replace("- [DECIDED] 404 `not_found` wins", "- [OPEN] Does 404 `not_found` win"));
    expect(await failed(sandbox)).toEqual([]);

    writeFileSync(proposal, original.replace(/## Needs your call[\s\S]*$/, "## Needs your call\n\nNothing to decide: the ticket fixes every rule.\n"));
    expect(await failed(sandbox)).toEqual([]);
  });

  it("fails a scenario without THEN, naming it, and a missing Domain line", async () => {
    const { sandbox, folder } = rescued();
    const delta = join(folder, "spec-delta.md");
    edit(delta, (t) => t.replace("- THEN status is `200` and the ids are, in order, `dep-020, dep-018, dep-016`", "- AND nothing else"));
    edit(delta, (t) => t.replace(/^Domain: .*$/m, ""));
    const result = await failed(sandbox);
    expect(result.map((c) => c.id)).toEqual(["domain", "scenarios"]);
    expect(result[1].msg).toContain("sans WHEN ou sans THEN : limit caps the number of deploys");
  });

  it("gives the line of a task without a command", async () => {
    const { sandbox, folder } = rescued();
    edit(join(folder, "tasks.md"), (t) => t.replace(" `npx tsc --noEmit`", ""));
    const [tasks] = await failed(sandbox);
    expect(tasks).toMatchObject({ id: "tasks", msg: expect.stringMatching(/sans commande de validation en fin de ligne : ligne 3 « Add `listDeploysByEnvironment/) });
  });

  it("names an invented path that no earlier task creates", async () => {
    const { sandbox, folder } = rescued();
    edit(join(folder, "tasks.md"), (t) => t.replace("- [ ] Run the full suite.", "- [ ] Wire `src/routes/environments.ts` into the app. `npm test`\n- [ ] Run the full suite."));
    expect(await failed(sandbox)).toEqual([
      { id: "paths", ok: false, msg: "chemin(s) introuvable(s) dans le sandbox, et qu'aucune tâche précédente ne crée : src/routes/environments.ts" },
    ]);
    edit(join(folder, "tasks.md"), (t) => t.replace("- [ ] Wire", "- [ ] Create `src/routes/environments.ts`. `npm test`\n- [ ] Wire"));
    expect(await failed(sandbox)).toEqual([]);
  });
});
