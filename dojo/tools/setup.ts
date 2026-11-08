// Step 0 setup (design D2, D4): plan first, then copy the template to the sandbox, install its
// dependencies and commit it. Like rescue, the screen and the run read the same plan.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { lastLines } from "../gates/00";
import { prefixProblem } from "../gates/lib/prefix";

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const templateDir = join(dojoDir, "sandbox-template");

export { prefixProblem };

/** Initials from a git user name: accents dropped, first letter of the first two words. */
export function suggestPrefix(name: string): string | null {
  const words = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (words.length < 2) return null;
  const prefix = `${words[0][0]}${words[1][0]}`;
  return prefixProblem(prefix) ? null : prefix;
}

export function gitUserName(): string {
  const out = spawnSync("git", ["config", "user.name"], { encoding: "utf8" });
  return out.status === 0 ? out.stdout.trim() : "";
}

export type SetupStepKind = "copy" | "guard" | "deps" | "git" | "tests";
/** One line of the plan. `command` is the shell line shown, null for the copy (done in code). */
export type SetupStep = { kind: SetupStepKind; label: string; command: string | null; run: boolean };
export type SetupPlan = { prefix: string; sandbox: string; shown: string; exists: boolean; steps: SetupStep[] };

/** Where the guard lives: machine-specific (the absolute path to dojo/), so gitignored. */
export const GUARD_FILE = ".claude/settings.local.json";

/**
 * The sandbox's guard: a session in the sandbox cannot read dojo/ (its steps, rubrics, gates and
 * solutions). Deny rules stop the Read and Edit tools; the Bash sandbox stops `cat`, `grep -r` or a
 * script at the OS level. The template's settings.json also blocks reads outside the folder.
 * Local port binding stays allowed: the tests (supertest) listen on 127.0.0.1, and without it
 * Claude reruns every test command outside the sandbox, with a permission prompt each time.
 */
export function guardSettings(dojo = dojoDir) {
  const real = realpathSync(dojo);
  return {
    permissions: { deny: [`Read(/${real}/**)`, `Edit(/${real}/**)`] },
    sandbox: { enabled: true, filesystem: { denyRead: [real] }, network: { allowLocalBinding: true } },
  };
}

/** True when the sandbox's local settings hold the guard for this dojo/. */
export function hasGuard(sandbox: string, dojo = dojoDir): boolean {
  try {
    const local = JSON.parse(readFileSync(join(sandbox, GUARD_FILE), "utf8"));
    const want = guardSettings(dojo);
    const deny: string[] = local?.permissions?.deny ?? [];
    const denyRead: string[] = local?.sandbox?.filesystem?.denyRead ?? [];
    return want.permissions.deny.every((r) => deny.includes(r)) && local?.sandbox?.enabled === true && denyRead.includes(want.sandbox.filesystem.denyRead[0]);
  } catch {
    return false;
  }
}

/** The committed placeholder of the repo's sandbox/ folder: never the participant's work. */
export const PLACEHOLDER = ".gitkeep";

/**
 * Keeps the guard file (it holds this machine's path) and the placeholder out of the sandbox's
 * git, idempotently. Called right after `git init`, before the initial commit, and by the guard.
 */
export function writeExclude(sandbox: string): void {
  if (!existsSync(join(sandbox, ".git"))) return;
  const exclude = join(sandbox, ".git/info/exclude");
  mkdirSync(dirname(exclude), { recursive: true });
  let current = existsSync(exclude) ? readFileSync(exclude, "utf8") : "";
  const missing = [`/${GUARD_FILE}`, `/${PLACEHOLDER}`].filter((line) => !current.split("\n").includes(line));
  if (missing.length === 0) return;
  if (current && !current.endsWith("\n")) current += "\n";
  writeFileSync(exclude, `${current}${missing.join("\n")}\n`);
}

/** Writes the guard after the initial commit, and keeps it out of git. */
export function writeGuard(sandbox: string): void {
  const file = join(sandbox, GUARD_FILE);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(guardSettings(), null, 2)}\n`);
  writeExclude(sandbox);
}

/** A sandbox to keep: the folder exists and holds something other than the placeholder. */
function hasContent(sandbox: string): boolean {
  return existsSync(sandbox) && readdirSync(sandbox).some((name) => name !== PLACEHOLDER);
}

const commitArgs = (prefix: string) => ["-c", `user.name=${prefix}`, "-c", `user.email=${prefix}@dojo.local`, "commit", "-q", "-m", "initial catalog app"];

/**
 * What setup would do for `sandbox`: an existing sandbox is kept, only its missing parts are added.
 * A missing, empty or placeholder-only folder is a new sandbox.
 */
export function planSetup({ prefix, sandbox, shown = relative(dojoDir, sandbox) || "." }: { prefix: string; sandbox: string; shown?: string }): SetupPlan {
  const exists = hasContent(sandbox);
  return {
    prefix,
    sandbox,
    shown,
    exists,
    steps: [
      { kind: "copy", label: `copie de sandbox-template/ vers ${shown} (sans node_modules)`, command: null, run: !exists },
      { kind: "deps", label: "installe les dépendances (lockfile)", command: "npm ci", run: !existsSync(join(sandbox, "node_modules")) },
      {
        kind: "git",
        label: "crée le dépôt git et le commit initial",
        command: `git init && git add -A && git ${commitArgs(prefix).filter((a) => a !== "-q").map((a) => (a.includes(" ") ? `"${a}"` : a)).join(" ")}`,
        run: !existsSync(join(sandbox, ".git")),
      },
      { kind: "guard", label: `protège le dojo : depuis ${shown}, claude ne peut pas lire dojo/ (${GUARD_FILE}, hors git)`, command: null, run: !hasGuard(sandbox) },
      { kind: "tests", label: "lance les tests (gate 00)", command: "npm test", run: true },
    ],
  };
}

export type SetupResult = { ok: true } | { ok: false; label: string; command: string | null; lines: string[] };

function run(cmd: string, args: string[], cwd: string) {
  return spawnSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });
}

/**
 * Runs the plan's copy, install and git steps (the tests run in gate 00), stopping on the first
 * failure with the last 15 lines of its output.
 */
export function applySetup(plan: SetupPlan): SetupResult {
  for (const step of plan.steps.filter((s) => s.run && s.kind !== "tests")) {
    const fail = (output: string): SetupResult => ({ ok: false, label: step.label, command: step.command, lines: lastLines(output, 15) });
    if (step.kind === "copy") {
      try {
        cpSync(templateDir, plan.sandbox, { recursive: true, filter: (src) => !relative(templateDir, src).split(sep).includes("node_modules") });
      } catch (err) {
        return fail(err instanceof Error ? err.message : String(err));
      }
    }
    if (step.kind === "guard") {
      try {
        writeGuard(plan.sandbox);
      } catch (err) {
        return fail(err instanceof Error ? err.message : String(err));
      }
    }
    if (step.kind === "deps") {
      const ci = run("npm", ["ci", "--no-audit", "--no-fund"], plan.sandbox);
      if (ci.status !== 0) return fail(`${ci.stdout ?? ""}\n${ci.stderr ?? ""}\n${ci.error?.message ?? ""}`);
    }
    if (step.kind === "git") {
      for (const args of [["init", "-q"], ["add", "-A"], commitArgs(plan.prefix)]) {
        const git = run("git", args, plan.sandbox);
        if (git.status !== 0) return fail(`${git.stdout ?? ""}\n${git.stderr ?? ""}`);
        if (args[0] === "init") writeExclude(plan.sandbox);
      }
    }
  }
  return { ok: true };
}
