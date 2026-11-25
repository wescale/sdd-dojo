import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { run } from "./dojo";
import { dojoDir, freshStateDir } from "./testkit";

/** A hook's output in host mode, or in Docker mode with `runtime: "docker"`. */
const hook = (name: string, input = "", runtime: "host" | "docker" = "host") => {
  const { DOJO_RUNTIME: _, ...env } = process.env;
  return spawnSync("sh", [join(dojoDir, ".claude/hooks", name)], { input, encoding: "utf8", env: runtime === "docker" ? { ...env, DOJO_RUNTIME: "docker" } : env }).stdout.trim();
};
const statusline = (modelId: string | null) => hook("statusline.sh", modelId === null ? "" : JSON.stringify({ model: { id: modelId, display_name: "x" } }));

beforeEach(() => freshStateDir());

describe("statusline", () => {
  it("names the dojo before any journey", () => {
    expect(statusline("claude-opus-5-5")).toBe("🥋 SDD Dojo");
  });

  it("shows prefix, belt, step, stars and achievements on Opus", async () => {
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp"]);
    expect(statusline("claude-opus-5-5")).toBe("🥋 dp │ ⚪ Note 1/1 │ ⭐ 0 │ 🏆 0");
  });

  it("warns when the model is not Opus", async () => {
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp"]);
    expect(statusline("claude-sonnet-5-5")).toMatch(/│ ⚠ modèle ≠ Opus$/);
    expect(statusline(null)).not.toContain("⚠");
  });
});

describe("SessionStart hook", () => {
  it("says the dojo is in the band, where they left off, and what to do with no band", async () => {
    expect(hook("session-start.sh")).toMatch(/No journey has started: the band shows the welcome panel\./);
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp"]);
    await run(["hint"]);
    const line = hook("session-start.sh");
    expect(line).toMatch(/^SDD Dojo session\. Participant "dp" is at step 99 \(Note\), screen "menu"; the band shows where they left off\./);
    expect(line).toContain("Mets Claude Code à jour (version 2.1.316 ou plus");
  });

  it("says to run npm ci first when dojo/node_modules is missing", () => {
    // A copy of the hooks in a folder without node_modules.
    const dir = mkdtempSync(join(tmpdir(), "dojo-copy-"));
    cpSync(join(dojoDir, ".claude/hooks"), join(dir, ".claude/hooks"), { recursive: true });
    const out = spawnSync("sh", [join(dir, ".claude/hooks/session-start.sh")], { encoding: "utf8", env: process.env }).stdout.trim();
    expect(out).toContain("« Lance d'abord `npm ci` dans `dojo/`, puis relance claude. »");
    expect(hook("session-start.sh")).not.toContain("npm ci");
  });

  it("names Docker mode and gives no update advice there", async () => {
    expect(hook("session-start.sh", "", "docker")).toMatch(/^SDD Dojo session \(Docker mode\)\. No journey has started/);
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp"]);
    const line = hook("session-start.sh", "", "docker");
    expect(line).toMatch(/^SDD Dojo session \(Docker mode\)\. Participant "dp" is at step 99/);
    expect(line).toContain("« Relance claude depuis dojo/, dans un terminal, puis tape /dojo. »");
    expect(line).not.toMatch(/à jour|version/);
    expect(hook("session-start.sh")).not.toContain("Docker");
  });
});
