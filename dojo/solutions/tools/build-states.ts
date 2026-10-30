// Regenerates solutions/states/step-1 … step-6 by running the reference factory headlessly on Opus
// in a temp sandbox outside the repo (design D7). Needs a local, logged-in `claude` CLI.
// Usage (from dojo/): npm run solutions:build [-- --from <n> | --only <n> [--write]] [--dry-run] [--read-skill]
import { spawnSync } from "node:child_process";
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EXCLUDES, readManifest, STEPS } from "./check-states";
import { needsYourCall } from "../../gates/lib/parsers";

const here = dirname(fileURLToPath(import.meta.url));
const solutionsDir = resolve(here, "..");
const template = resolve(solutionsDir, "../sandbox-template");
const buildDir = join(tmpdir(), "sdd-dojo-build");
const work = join(buildDir, "sandbox");
const logs = join(buildDir, "logs");
const confirmDir = join(buildDir, "confirm");
const buildLog = join(solutionsDir, "states/build-log.json");

const PHASES: Record<number, { skill: string; ticket: string }> = {
  1: { skill: "ref-plan", ticket: "T1" },
  2: { skill: "ref-implement", ticket: "T1" },
  3: { skill: "ref-review", ticket: "T1" },
  4: { skill: "ref-archive", ticket: "T1" },
  5: { skill: "ref-plan", ticket: "T2" },
  6: { skill: "ref-auto", ticket: "T3" },
};
// After these steps an [OPEN] item must be answered by the author before going on (D7.4), then
// the step runs again so the plan follows the answers.
const PAUSE_ON_OPEN: Record<number, string> = { 1: "t1", 6: "t3" };

const ALLOWED_TOOLS = [
  "Read", "Edit", "Write", "Glob", "Grep", "Agent", "Task", "Skill",
  "Bash(npm *)", "Bash(npx *)", "Bash(git *)", "Bash(rg *)", "Bash(grep *)",
  "Bash(ls *)", "Bash(mkdir *)", "Bash(mv *)", "Bash(date *)",
];

const argv = process.argv.slice(2);
const arg = (name: string) => {
  const i = argv.indexOf(name);
  return i >= 0 ? Number(argv[i + 1]) : undefined;
};
const dryRun = argv.includes("--dry-run");
const readSkill = argv.includes("--read-skill");
const only = arg("--only");
// `--only` rebuilds a committed state to compare it with a fresh run: it writes the snapshot under
// `confirm/` unless `--write` asks to replace `states/step-<n>/`.
const writeStates = only === undefined || argv.includes("--write");
const from = only ?? arg("--from") ?? 1;
const to = only ?? 6;
if (!STEPS.includes(from as (typeof STEPS)[number]) || to < from) {
  console.error("--from/--only must be a step between 1 and 6");
  process.exit(1);
}

const prompt = (step: number) => {
  const { skill, ticket } = PHASES[step];
  return readSkill ? `Read .claude/skills/${skill}/SKILL.md and follow it for ${ticket}.` : `/${skill} ${ticket}`;
};

const claudeArgs = (step: number) => [
  "-p", prompt(step),
  "--model", "opus",
  "--setting-sources", "project",
  "--permission-mode", "acceptEdits",
  "--allowedTools", ALLOWED_TOOLS.join(","),
  "--output-format", "stream-json", "--verbose",
];

// The build may run from inside a Claude Code session: drop its markers so the child is a normal,
// independent session (auth comes from the login, not from these variables).
const childEnv = Object.fromEntries(
  Object.entries(process.env).filter(
    ([k]) => !(k === "CLAUDECODE" || k === "CLAUDE_PID" || (k.startsWith("CLAUDE_CODE_") && !/^CLAUDE_CODE_(USE_|OAUTH)/.test(k))),
  ),
);

function sh(cmd: string, args: string[], cwd = work): string {
  const result = spawnSync(cmd, args, { cwd, env: childEnv, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed:\n${result.stderr || result.stdout}`);
  return result.stdout;
}

const rsync = (src: string, dest: string, del = true) =>
  sh("rsync", ["-a", ...(del ? ["--delete"] : []), ...EXCLUDES.flatMap((e) => ["--exclude", e]), `${src}/`, `${dest}/`], solutionsDir);

const git = (...args: string[]) => sh("git", ["-c", "user.name=SDD Dojo build", "-c", "user.email=build@sdd-dojo.local", ...args]);
const commitAll = (message: string): boolean => {
  git("add", "-A");
  if (!git("status", "--porcelain").trim()) return false;
  git("commit", "-q", "-m", message);
  return true;
};

const manifest = readManifest(solutionsDir);
const componentsOf = (step: number) => manifest.steps[step].components;

function install(step: number): void {
  for (const c of componentsOf(step)) {
    const dest = join(work, c.to);
    rmSync(dest, { recursive: true, force: true });
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(join(solutionsDir, c.from), dest, { recursive: true });
  }
}

/** The [OPEN] items and unmarked lines of the change's `## Needs your call`, or null if none. */
function openItems(id: string): { file: string; items: string[] } | null {
  const changes = join(work, ".sdd/changes");
  const folder = existsSync(changes) ? readdirSync(changes).find((n) => n.startsWith(`${id}-`)) : undefined;
  if (!folder) return null;
  const file = join(changes, folder, "proposal.md");
  if (!existsSync(file)) return null;
  const call = needsYourCall(readFileSync(file, "utf8"));
  const items = [
    ...call.items.filter((i) => i.status === "OPEN").map((i) => `[OPEN] ${i.text}`),
    ...call.unmarked.map((line) => `(no marker) ${line}`),
  ];
  return items.length ? { file, items } : null;
}

/** Blocks until the author has rewritten every [OPEN] item of the proposal as [DECIDED]. */
function waitForDecisions(open: { file: string; items: string[] }): void {
  console.log(`\n⏸  Open or unmarked items in ${open.file}:`);
  for (const item of open.items) console.log(`   - ${item}`);
  console.log("   Rewrite each as `- [DECIDED] <answer>` in that file; the build resumes on its own.");
  const poll = new Int32Array(new SharedArrayBuffer(4));
  const pending = () => {
    const call = needsYourCall(readFileSync(open.file, "utf8"));
    return call.unmarked.length > 0 || call.items.some((i) => i.status === "OPEN");
  };
  while (pending()) {
    Atomics.wait(poll, 0, 0, 5000);
  }
  console.log("▶  Decisions recorded, resuming.");
}

type StreamEvent = { type: string; subtype?: string; [k: string]: unknown };

function runClaude(step: number): StreamEvent | undefined {
  mkdirSync(logs, { recursive: true });
  const logFile = join(logs, `step-${step}.jsonl`);
  const fd = openSync(logFile, "w");
  console.log(`   claude ${prompt(step)}  (log: ${logFile})`);
  const result = spawnSync("claude", claudeArgs(step), { cwd: work, env: childEnv, stdio: ["ignore", fd, "inherit"] });
  closeSync(fd);
  const events = readFileSync(logFile, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as StreamEvent);
  const init = events.find((e) => e.type === "system" && e.subtype === "init");
  if (init) {
    const names = (v: unknown) => (Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : (x as { name?: string }).name)).join(", ") : "-");
    console.log(`   init: model=${init.model} plugins=[${names(init.plugins)}] skills=[${names(init.skills)}] mcp=[${names(init.mcp_servers)}]`);
  }
  const final = events.findLast((e) => e.type === "result");
  if (result.status !== 0 || !final || final.is_error) {
    throw new Error(`step ${step}: claude exited ${result.status}${final ? `: ${String(final.result).slice(0, 500)}` : ""}`);
  }
  console.log(`   ${String(final.result).split("\n").slice(0, 12).join("\n   ")}`);
  return final;
}

// One commit per earlier step, so the history has the plan commit the reviewer diffs from.
function prepare(): void {
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  rsync(template, work);
  sh("npm", ["ci", "--no-audit", "--no-fund"]);
  git("init", "-q");
  commitAll("initial commit");
  for (let s = 1; s < from; s++) {
    rsync(join(solutionsDir, `states/step-${s}`), work);
    install(s);
    commitAll(`state at the end of step ${s}`);
  }
}

function snapshotDir(step: number): string {
  return writeStates ? join(solutionsDir, `states/step-${step}`) : join(confirmDir, `step-${step}`);
}

if (dryRun) {
  console.log(`Dry run: nothing is written.\nWork dir: ${work}`);
  console.log("Base: sandbox-template, then npm ci, git init, initial commit");
  for (let s = 1; s < from; s++) {
    console.log(`Replay step ${s}: states/step-${s}, install ${componentsOf(s).map((c) => `${c.from} → ${c.to}`).join(", ")}, commit`);
  }
  for (let s = from; s <= to; s++) {
    console.log(`\nStep ${s}`);
    for (const c of componentsOf(s)) console.log(`  install ${c.from} → ${c.to}`);
    console.log(`  (cd ${work} && claude ${claudeArgs(s).map((a) => (/[\s*()<>]/.test(a) ? `'${a}'` : a)).join(" ")})`);
    if (PAUSE_ON_OPEN[s]) console.log(`  pause while .sdd/changes/${PAUSE_ON_OPEN[s]}-*/proposal.md has [OPEN] or unmarked items, then rerun`);
    console.log(`  snapshot → ${snapshotDir(s)}/ (without ${EXCLUDES.join(", ")})`);
  }
  process.exit(0);
}

const cliVersion = spawnSync("claude", ["--version"], { encoding: "utf8", env: childEnv }).stdout.trim();
console.log(`Building steps ${from}–${to} in ${work} (claude ${cliVersion})`);
prepare();
const history: unknown[] = existsSync(buildLog) ? JSON.parse(readFileSync(buildLog, "utf8")) : [];

for (let step = from; step <= to; step++) {
  console.log(`\n── Step ${step}: ${prompt(step)}`);
  install(step);
  commitAll(`factory for step ${step}`);
  const started = Date.now();
  const runs = [runClaude(step)];
  const pauseId = PAUSE_ON_OPEN[step];
  let open = pauseId ? openItems(pauseId) : null;
  while (open) {
    waitForDecisions(open);
    commitAll(`decide(${pauseId}): answer open questions`);
    // Run the step again: the plan follows the answers, and ref-auto goes past its gate.
    runs.push(runClaude(step));
    open = openItems(pauseId);
  }
  if (commitAll(`build: leftovers of step ${step}`)) console.log("   ⚠ the session left uncommitted changes (committed by the build)");
  const state = snapshotDir(step);
  mkdirSync(state, { recursive: true });
  rsync(work, state);
  if (writeStates) {
    const sum = (key: string) => runs.reduce((total, r) => total + (Number(r?.[key]) || 0), 0);
    history.push({
      step,
      builtAt: new Date(started).toISOString(),
      seconds: Math.round((Date.now() - started) / 1000),
      cli: cliVersion,
      prompt: prompt(step),
      sessions: runs.length,
      turns: sum("num_turns"),
      costUsd: Math.round(sum("total_cost_usd") * 100) / 100,
    });
    writeFileSync(buildLog, `${JSON.stringify(history, null, 2)}\n`);
  }
  console.log(`   snapshot → ${state}/`);
  if (!writeStates) console.log(`   compare: diff -r ${join(solutionsDir, `states/step-${step}`)} ${state}`);
}
console.log(
  writeStates
    ? "\nDone. Next: npm run solutions:check, then read the diff of states/."
    : "\nDone. states/ is unchanged; rerun with --write to replace it.",
);
