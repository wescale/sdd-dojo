import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { gate, hasSkillCreator } from "./00";
import { GUARD_FILE, writeGuard } from "../tools/setup";

const dojo = join(dirname(fileURLToPath(import.meta.url)), "..");
const template = join(dojo, "sandbox-template");
const templateDeps = join(template, "node_modules");

/** A config folder with skill-creator installed as a plugin, as a user skill, or not at all. */
function configDir(kind: "plugin" | "skill" | "none"): string {
  const dir = mkdtempSync(join(tmpdir(), "claude-config-"));
  mkdirSync(join(dir, "plugins"), { recursive: true });
  const plugins = { version: 2, plugins: { ...(kind === "plugin" ? { "skill-creator@claude-plugins-official": [{ scope: "user" }] } : {}), "other@x": [] } };
  writeFileSync(join(dir, "plugins/installed_plugins.json"), JSON.stringify(plugins));
  if (kind === "skill") {
    mkdirSync(join(dir, "skills/skill-creator"), { recursive: true });
    writeFileSync(join(dir, "skills/skill-creator/SKILL.md"), "---\nname: skill-creator\n---\n");
  }
  return dir;
}

/** A set-up sandbox: the template, its dependencies linked, one commit. */
function sandbox(): string {
  const dir = mkdtempSync(join(tmpdir(), "gate00-"));
  cpSync(template, dir, { recursive: true, filter: (src) => !src.includes("node_modules") });
  symlinkSync(templateDeps, join(dir, "node_modules"));
  const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=dp", "-c", "user.email=dp@dojo.local", ...args], { cwd: dir });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "initial catalog app");
  writeGuard(dir);
  return dir;
}

const failed = (sandbox: string, prefix = "dp") => gate({ sandbox, prefix }).filter((c) => !c.ok).map((c) => c.id);

let saved: string | undefined;
beforeEach(() => {
  saved = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = configDir("plugin");
});
afterEach(() => {
  if (saved === undefined) delete process.env.CLAUDE_CONFIG_DIR;
  else process.env.CLAUDE_CONFIG_DIR = saved;
});

describe("skill-creator detection", () => {
  it("finds the plugin or the user skill", () => {
    expect(hasSkillCreator(configDir("plugin"))).toBe(true);
    expect(hasSkillCreator(configDir("skill"))).toBe(true);
    expect(hasSkillCreator(configDir("none"))).toBe(false);
  });
});

describe("gate 00 without a sandbox", () => {
  it("fails on a missing folder, and still checks the prefix and skill-creator", () => {
    expect(gate({ sandbox: join(tmpdir(), "no-such-sandbox"), prefix: "dp" }).map((c) => [c.id, c.ok])).toEqual([
      ["sandbox", false],
      ["prefix", true],
      ["skill-creator", true],
    ]);
  });

  it("refuses a sandbox inside dojo/", () => {
    const checks = gate({ sandbox: join(dojo, "fixtures"), prefix: "dp" });
    expect(checks[0]).toMatchObject({ id: "sandbox", ok: false, msg: expect.stringContaining("dans dojo/") });
  });
});

// Each gate run starts `npm test` in the sandbox: a few seconds apiece.
describe.skipIf(!existsSync(templateDeps))("gate 00 on a set-up sandbox", { timeout: 60_000 }, () => {
  it("passes", () => {
    const checks = gate({ sandbox: sandbox(), prefix: "dp" });
    expect(checks.map((c) => c.id)).toEqual(["sandbox", "template", "git", "deps", "tests", "prefix", "guard", "opus", "skill-creator"]);
    expect(checks.filter((c) => !c.ok)).toEqual([]);
  });

  it("fails each broken part on its own check", () => {
    const noTemplate = sandbox();
    rmSync(join(noTemplate, "backlog/T1.md"));
    expect(failed(noTemplate)).toEqual(["template"]);
    const noGuard = sandbox();
    rmSync(join(noGuard, GUARD_FILE));
    expect(failed(noGuard)).toEqual(["guard"]);

    const noGit = sandbox();
    rmSync(join(noGit, ".git"), { recursive: true });
    expect(failed(noGit)).toEqual(["git"]);

    const noCommit = sandbox();
    rmSync(join(noCommit, ".git"), { recursive: true });
    spawnSync("git", ["init", "-q"], { cwd: noCommit });
    expect(failed(noCommit)).toEqual(["git"]);

    const noDeps = sandbox();
    rmSync(join(noDeps, "node_modules"));
    expect(failed(noDeps)).toEqual(["deps"]);

    const noOpus = sandbox();
    writeFileSync(join(noOpus, ".claude/settings.json"), '{ "model": "sonnet", "permissions": { "blockReadsOutsideWorkingDirectories": true } }');
    expect(failed(noOpus)).toEqual(["opus"]);

    expect(failed(sandbox(), "DP-1")).toEqual(["prefix"]);
    expect(failed(sandbox(), "ref")).toEqual(["prefix"]);

    process.env.CLAUDE_CONFIG_DIR = configDir("none");
    const noSkillCreator = gate({ sandbox: sandbox(), prefix: "dp" }).find((c) => c.id === "skill-creator");
    expect(noSkillCreator).toMatchObject({ ok: false, msg: expect.stringContaining("/plugin install skill-creator@claude-plugins-official") });
  });

  it("fails a red test suite, naming npm test and its last lines", () => {
    const red = sandbox();
    writeFileSync(join(red, "tests/broken.test.ts"), 'import { it, expect } from "vitest";\nit("is red", () => expect(1).toBe(2));\n');
    const tests = gate({ sandbox: red, prefix: "dp" }).find((c) => c.id === "tests");
    expect(tests?.ok).toBe(false);
    expect(tests?.msg).toMatch(/^npm test est rouge :\n/);
    expect(tests?.msg).toMatch(/failed/i);
  });
});
