import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { run } from "./dojo";
import { dojoDir, freshStateDir } from "./testkit";

const hook = (name: string, input = "") =>
  spawnSync("sh", [join(dojoDir, ".claude/hooks", name)], { input, encoding: "utf8", env: process.env }).stdout.trim();
const statusline = (modelId: string | null) => hook("statusline.sh", modelId === null ? "" : JSON.stringify({ model: { id: modelId, display_name: "x" } }));

beforeEach(() => freshStateDir());

describe("statusline", () => {
  it("invites to type /dojo before any journey", () => {
    expect(statusline("claude-opus-5-5")).toBe("🥋 tape /dojo pour commencer");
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
  it("says to type /dojo, or where to resume", async () => {
    expect(hook("session-start.sh")).toMatch(/No journey has started: tell the participant to type \/dojo/);
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp"]);
    await run(["hint"]);
    expect(hook("session-start.sh")).toBe('SDD Dojo session. Participant "dp" is at step 99 (Note), screen "menu". Tell them to type /dojo to resume.');
  });
});
