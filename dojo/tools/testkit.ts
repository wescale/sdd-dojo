// Test helpers: demo sandboxes and journeys in temp folders.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const demo = join(dojoDir, "fixtures/demo");

/** A git repo holding a copy of `tree` (no node_modules), committed. */
export function gitSandbox(tree = join(dojoDir, "sandbox-template")): string {
  const sandbox = mkdtempSync(join(tmpdir(), "dojo-sandbox-"));
  cpSync(tree, sandbox, { recursive: true, filter: (src) => !src.includes("node_modules") });
  const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: sandbox, encoding: "utf8" });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "initial catalog app");
  return sandbox;
}

export function write(root: string, files: Record<string, string>): void {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
}

/** A sandbox that passes the demo gate for `prefix`: the demo state plus the renamed reference skill. */
export function passingDemoSandbox(prefix = "dp"): string {
  const sandbox = gitSandbox(join(demo, "solutions/states/step-99"));
  const skill = readFileSync(join(demo, "solutions/skills/ref-note/SKILL.md"), "utf8").replaceAll("ref-", `${prefix}-`);
  write(sandbox, { [`.claude/skills/${prefix}-note/SKILL.md`]: skill });
  return sandbox;
}

/** Points the dojo state at a fresh temp folder. */
export function freshStateDir(): string {
  process.env.DOJO_STATE_DIR = mkdtempSync(join(tmpdir(), "dojo-state-"));
  return process.env.DOJO_STATE_DIR;
}

/**
 * A content root holding the demo step (99) and, after it, the real Retro bonus as step 100:
 * the demo journey with a bonus ahead (add-bonus-retro).
 */
export function bonusContent(): string {
  const root = mkdtempSync(join(tmpdir(), "dojo-bonus-"));
  cpSync(demo, root, { recursive: true });
  const retro = readFileSync(join(dojoDir, "steps/06-retro.md"), "utf8").replace("step: 6", "step: 100");
  write(root, { "steps/100-retro.md": retro });
  return root;
}
