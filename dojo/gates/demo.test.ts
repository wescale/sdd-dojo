import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runGate } from "./run";

const dojo = join(dirname(fileURLToPath(import.meta.url)), "..");
const demo = join(dojo, "fixtures/demo");

/** A copy of `tree` (no node_modules) in a temp dir. */
function copy(tree: string): string {
  const sandbox = mkdtempSync(join(tmpdir(), "demo-gate-"));
  cpSync(tree, sandbox, { recursive: true, filter: (src) => !src.includes("node_modules") });
  return sandbox;
}

/** The demo state with the reference skill installed as `dp-note`. */
function rescued(): string {
  const sandbox = copy(join(demo, "solutions/states/step-99"));
  const skill = readFileSync(join(demo, "solutions/skills/ref-note/SKILL.md"), "utf8").replaceAll("ref-", "dp-");
  mkdirSync(join(sandbox, ".claude/skills/dp-note"), { recursive: true });
  writeFileSync(join(sandbox, ".claude/skills/dp-note/SKILL.md"), skill);
  return sandbox;
}

const failed = (result: Awaited<ReturnType<typeof runGate>>) =>
  "error" in result ? [result.error] : result.checks.filter((c) => !c.ok).map((c) => c.id);

describe("demo gate (step 99)", () => {
  it("passes on the demo state with the reference skill", async () => {
    expect(await runGate(99, rescued(), "dp", "fixtures/demo")).toMatchObject({ verdict: "PASS" });
  });

  it("fails on the template", async () => {
    expect(failed(await runGate(99, copy(join(dojo, "sandbox-template")), "dp", "fixtures/demo"))).toEqual(["skill", "note"]);
  });

  it("fails a note without the ticket title or with one risk", async () => {
    const sandbox = rescued();
    const note = join(sandbox, ".sdd/notes/T1.md");
    writeFileSync(note, "# Note T1\n\nRésumé.\n\n## Risques\n\n- un seul\n");
    expect(failed(await runGate(99, sandbox, "dp", "fixtures/demo"))).toEqual(["title", "risques"]);
  });

  it("fails a skill under another prefix", async () => {
    const sandbox = rescued();
    rmSync(join(sandbox, ".claude"), { recursive: true });
    expect(failed(await runGate(99, sandbox, "dp", "fixtures/demo"))).toEqual(["skill"]);
  });
});
