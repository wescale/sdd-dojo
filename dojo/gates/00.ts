// Gate 00, setup (design D5): the sandbox is a committed copy of the template with its
// dependencies and green tests, the prefix is valid, Opus is pinned and skill-creator installed.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { prefixProblem } from "./lib/prefix";
import { GUARD_FILE, hasGuard } from "../tools/setup";
import type { Check, GateContext } from "./lib/types";

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const SKILL_CREATOR_INSTALL = "/plugin install skill-creator@claude-plugins-official";
const TEMPLATE_FILES = ["src/app.ts", "backlog/T1.md", "package.json", "tests"];
const TEST_TIMEOUT_MS = 120_000;

/** The last `n` non-empty lines of a command's output, without colour codes. */
export function lastLines(output: string, n: number): string[] {
  return output
    .replace(/\x1b\[[0-9;]*m/g, "")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .slice(-n);
}

/** `npm test` in the sandbox, outside any vitest run of the dojo itself. */
function npmTest(sandbox: string) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST")));
  return spawnSync("npm", ["test"], { cwd: sandbox, encoding: "utf8", timeout: TEST_TIMEOUT_MS, env: { ...env, CI: "1", NO_COLOR: "1", FORCE_COLOR: "0" } });
}

/** True when skill-creator is installed as a plugin or as a user skill. */
export function hasSkillCreator(configDir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude")): boolean {
  const plugins = join(configDir, "plugins/installed_plugins.json");
  if (existsSync(plugins)) {
    try {
      const data = JSON.parse(readFileSync(plugins, "utf8"));
      const keys = [...Object.keys(data?.plugins ?? {}), ...Object.keys(data ?? {})];
      if (keys.some((k) => k.startsWith("skill-creator@"))) return true;
    } catch {
      // An unreadable file: fall through to the user skills folder.
    }
  }
  return existsSync(join(configDir, "skills/skill-creator/SKILL.md"));
}

function blocksOutsideReads(sandbox: string): boolean {
  try {
    return JSON.parse(readFileSync(join(sandbox, ".claude/settings.json"), "utf8")).permissions?.blockReadsOutsideWorkingDirectories === true;
  } catch {
    return false;
  }
}

function pinsOpus(sandbox: string): boolean {
  try {
    return JSON.parse(readFileSync(join(sandbox, ".claude/settings.json"), "utf8")).model === "opus";
  } catch {
    return false;
  }
}

export function gate({ sandbox, prefix }: GateContext): Check[] {
  const checks: Check[] = [];
  const add = (id: string, ok: boolean, msg: string) => checks.push({ id, ok, msg });
  const independent = () => {
    const problem = prefixProblem(prefix);
    add("prefix", !problem, problem ?? `préfixe ${prefix} : tes skills s'appelleront ${prefix}-plan, ${prefix}-implement…`);
  };
  const skillCreator = () => {
    const ok = hasSkillCreator();
    add("skill-creator", ok, ok ? "skill-creator est installé" : `skill-creator est introuvable. Dans le terminal 2 (claude), tape :\n  ${SKILL_CREATOR_INSTALL}`);
  };

  const inDojo = existsSync(sandbox) && !relative(realpathSync(dojoDir), realpathSync(sandbox)).startsWith("..");
  if (!existsSync(sandbox) || inDojo) {
    add("sandbox", false, inDojo ? `${sandbox} est dans dojo/ : le sandbox doit être à côté, dans sandbox/` : `le dossier ${sandbox} n'existe pas`);
    independent();
    skillCreator();
    return checks;
  }
  add("sandbox", true, "sandbox/ existe");

  const missing = TEMPLATE_FILES.filter((f) => !existsSync(join(sandbox, f)));
  add("template", !missing.length, missing.length ? `il manque ${missing.join(", ")} : ce n'est pas une copie de sandbox-template/` : "les fichiers de l'app Catalog sont là");

  const count = existsSync(join(sandbox, ".git")) ? spawnSync("git", ["rev-list", "--count", "HEAD"], { cwd: sandbox, encoding: "utf8" }) : null;
  const commits = count?.status === 0 ? Number(count.stdout.trim()) : 0;
  add("git", commits >= 1, !count ? "pas de dépôt git (.git manquant)" : commits ? `dépôt git, ${commits} commit(s)` : "dépôt git sans commit initial");

  if (!missing.length) {
    const deps = existsSync(join(sandbox, "node_modules/.bin/vitest"));
    add("deps", deps, deps ? "node_modules est installé" : "node_modules manque : lance npm ci dans sandbox/");
    if (deps) {
      const run = npmTest(sandbox);
      const summary = /Tests\s+(.+)/.exec(run.stdout ?? "")?.[1]?.trim();
      const ok = run.status === 0;
      const why = run.error ? `ne s'est pas terminé en ${TEST_TIMEOUT_MS / 1000} s` : "est rouge";
      add(
        "tests",
        ok,
        ok
          ? `npm test est vert${summary ? ` (${summary})` : ""}`
          : [`npm test ${why} :`, ...lastLines(`${run.stderr ?? ""}\n${run.stdout ?? ""}`, 8).map((l) => `  ${l}`)].join("\n"),
      );
    }
  }

  independent();
  const guard = hasGuard(sandbox) && blocksOutsideReads(sandbox);
  add("guard", guard, guard ? "le sandbox ne peut pas lire dojo/ (garde-fou en place)" : `le garde-fou manque (${GUARD_FILE}) : relance l'installation`);
  const opus = pinsOpus(sandbox);
  add("opus", opus, opus ? ".claude/settings.json fixe le modèle Opus" : '.claude/settings.json ne fixe pas "model": "opus"');
  skillCreator();
  return checks;
}
