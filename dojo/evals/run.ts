// Eval harness (design D10, D11, §14). Needs a local, logged-in `claude` CLI and runs real Opus
// sessions, except `--only broken`.
// Usage (from dojo/): npm run evals -- --step <n> [--content <root>] [--only participants|judge|broken]
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { runGate } from "../gates/run";
import type { GateResult } from "../gates/lib/types";
import { fill, loadSteps, type Step } from "../tools/content";
import { parseReply } from "../tools/dojo";
import { initProgress, loadAchievements, recordGate } from "../tools/scoring";
import {
  brokenEvals,
  dojoDir,
  exitCode,
  loadStepEvals,
  makeReport,
  makeSandbox,
  PREFIX,
  table,
  writeReport,
  type EvalResult,
  type StepEvals,
} from "./lib";

type Level = "seed" | "contract" | "own";
const EXPECTED: Record<Level, string> = { seed: "FAIL", contract: "⭐ or ⭐⭐", own: "⭐⭐⭐" };
const TIMEOUT = 15 * 60 * 1000;

// What a simulated participant's session may do without a prompt (as in build-states.ts).
const ALLOWED_TOOLS = [
  "Read", "Edit", "Write", "Glob", "Grep", "Agent", "Task", "Skill",
  "Bash(npm *)", "Bash(npx *)", "Bash(git *)", "Bash(ls *)", "Bash(mkdir *)", "Bash(cat *)", "Bash(python3 *)",
];

// The harness may run inside a Claude Code session: drop its markers so each child is independent.
const childEnv = Object.fromEntries(
  Object.entries(process.env).filter(
    ([k]) => !(k === "CLAUDECODE" || k === "CLAUDE_PID" || (k.startsWith("CLAUDE_CODE_") && !/^CLAUDE_CODE_(USE_|OAUTH)/.test(k))),
  ),
);

type Run = { status: number | null; stdout: string; ms: number };

function claude(args: string[], cwd: string, log: string, env: NodeJS.ProcessEnv = {}): Promise<Run> {
  const start = Date.now();
  return new Promise((done) => {
    const child = spawn("claude", args, { cwd, env: { ...childEnv, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    const timer = setTimeout(() => child.kill("SIGTERM"), TIMEOUT);
    child.on("close", (status) => {
      clearTimeout(timer);
      writeFileSync(log, stdout);
      if (stderr) writeFileSync(`${log}.stderr`, stderr);
      done({ status, stdout, ms: Date.now() - start });
    });
  });
}

/** Messages of a `stream-json` run, or of a `json` run (an array). */
function messages(stdout: string): Record<string, unknown>[] {
  const trimmed = stdout.trim();
  if (trimmed.startsWith("[")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return [];
    }
  }
  return trimmed.split("\n").flatMap((line) => {
    try {
      return [JSON.parse(line)];
    } catch {
      return [];
    }
  });
}

const finalResult = (stdout: string) => String(messages(stdout).find((m) => m.type === "result")?.result ?? "");

/** True when the session invoked skill-creator through the Skill tool. */
function usedSkillCreator(stdout: string): boolean {
  return messages(stdout).some((m) => {
    const content = (m.message as { content?: unknown[] } | undefined)?.content;
    return Array.isArray(content) && content.some((c) => {
      const call = c as { type?: string; name?: string; input?: { skill?: string } };
      return call.type === "tool_use" && call.name === "Skill" && /skill-creator/.test(call.input?.skill ?? "");
    });
  });
}

/** Where a simulated participant drafts the skill: headless sessions may not write under `.claude/`. */
export const draftDir = (step: Step) => `skill-draft/${PREFIX}-${step.skill}`;

/** Moves the drafted skill into `.claude/skills/`, as skill-creator would have written it. */
function installDraft(sandbox: string, step: Step): void {
  const draft = join(sandbox, draftDir(step));
  const target = join(sandbox, ".claude/skills", `${PREFIX}-${step.skill}`);
  if (existsSync(draft) && !existsSync(target)) {
    mkdirSync(dirname(target), { recursive: true });
    renameSync(draft, target);
  }
  rmSync(join(sandbox, "skill-draft"), { recursive: true, force: true });
}

/** The brief's seed prompt with the level's additions in place of the « <Mes ajouts : …> » line. */
export function buildPrompt(step: Step, level: Level, input: StepEvals): string {
  const additions =
    level === "seed" ? [] : [...step.contrat.map((c) => `- ${fill(c, PREFIX, step).replace(/`/g, "")}`), ...(level === "own" ? [`- ${input.ownRule}`] : [])];
  const seed = fill(step.prompt, PREFIX, step)
    .split(/\r?\n/)
    .flatMap((line) => (/^<?(?:Mes ajouts|My additions)\s*:/.test(line) ? (additions.length ? ["Mes ajouts :", ...additions] : []) : [line]));
  return [
    ...seed,
    "",
    "You are running without a human: use skill-creator if it is available, otherwise write the skill",
    "file directly. Ask no questions, decide yourself and finish. Only create the skill: do not run it.",
    `Write the skill folder to ${draftDir(step)}/ (with its SKILL.md), not to .claude/skills/: writes`,
    "under .claude/ are not allowed in this session, and the folder is installed from there for you.",
  ].join("\n");
}

const sessionArgs = (prompt: string) => [
  "-p", prompt,
  "--model", "opus",
  "--permission-mode", "acceptEdits",
  "--allowedTools", ALLOWED_TOOLS.join(","),
  "--output-format", "stream-json", "--verbose",
];

/** Runs dojo-gate headlessly on a sandbox and scores its reply as the conductor would. */
async function gateOnce(step: Step, steps: Step[], contentRoot: string, sandbox: string, log: string) {
  const input = JSON.stringify({ step: step.step, prefix: PREFIX, sandboxPath: sandbox, contentRoot });
  // The agent saves its reply in the dojo state folder: give each run its own.
  const stateDir = mkdtempSync(join(tmpdir(), "dojo-eval-state-"));
  const run = await claude(["-p", input, "--agent", "dojo-gate", "--add-dir", sandbox, "--output-format", "json"], dojoDir, log, { DOJO_STATE_DIR: stateDir });
  const saved = join(stateDir, "gate-reply.json");
  // What the conductor would record: the saved reply (the final message is only a fallback).
  const raw = existsSync(saved) ? readFileSync(saved, "utf8") : finalResult(run.stdout);
  const runner = (await runGate(step.step, sandbox, PREFIX, contentRoot)) as GateResult;
  const p = initProgress({ prefix: PREFIX, sandboxPath: sandbox, contentRoot, now: new Date().toISOString() }, steps);
  p.current.step = step.step;
  const g = recordGate(p, steps, parseReply(raw), runner, new Date().toISOString(), loadAchievements());
  return { stars: g.stars, verdict: g.verdict, judgeDropped: g.judgeDropped, failed: g.checks.filter((c) => !c.ok).map((c) => c.id), ms: run.ms };
}

async function participant(level: Level, step: Step, steps: Step[], input: StepEvals, contentRoot: string, logs: string) {
  const start = Date.now();
  const sandbox = makeSandbox(input, contentRoot, level);
  const build = await claude(sessionArgs(buildPrompt(step, level, input)), sandbox, join(logs, `${level}-build.jsonl`));
  installDraft(sandbox, step);
  const skillDir = join(sandbox, ".claude/skills", `${PREFIX}-${step.skill}`);
  const base = { kind: "participant" as const, name: level, expected: EXPECTED[level], sandbox, skillCreator: usedSkillCreator(build.stdout) };
  if (!existsSync(skillDir)) {
    return { result: { ...base, actual: `no skill built (exit ${build.status})`, ok: level === "seed", ms: Date.now() - start }, sandbox: null };
  }
  await claude(sessionArgs(`/${PREFIX}-${step.skill} ${input.ticket}`), sandbox, join(logs, `${level}-run.jsonl`));
  const gate = await gateOnce(step, steps, contentRoot, sandbox, join(logs, `${level}-gate-1.json`));
  const actual = gate.verdict === "FAIL" ? `FAIL ${gate.failed.join(", ")}` : `PASS`;
  const ok = level === "seed" ? gate.verdict === "FAIL" : level === "contract" ? gate.stars >= 1 && gate.stars < 3 : gate.stars === 3;
  const result: EvalResult = { ...base, actual, ok, stars: [gate.stars], ms: Date.now() - start, detail: gate.judgeDropped ?? undefined };
  return { result, sandbox, gate };
}

async function main(argv: string[]): Promise<number> {
  const arg = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const stepNumber = Number(arg("--step"));
  const contentRoot = arg("--content") ?? ".";
  const only = arg("--only");
  if (!Number.isInteger(stepNumber) || (only && !["participants", "judge", "broken"].includes(only))) {
    console.error("usage: run.ts --step <n> [--content <root>] [--only participants|judge|broken]");
    return 2;
  }
  const steps = loadSteps(contentRoot);
  const step = steps.find((s) => s.step === stepNumber);
  if (!step) {
    console.error(`no step ${stepNumber} under ${contentRoot}/steps/`);
    return 2;
  }
  const input = await loadStepEvals(stepNumber);
  const startedAt = new Date().toISOString();
  const cli = only === "broken" ? "-" : spawnSync("claude", ["--version"], { encoding: "utf8", env: childEnv }).stdout.trim();
  const logs = join(dojoDir, "evals/reports/logs", `${stepNumber}-${startedAt.replace(/[:.]/g, "-")}`);
  mkdirSync(logs, { recursive: true });

  const evals: EvalResult[] = [];
  if (!only || only === "broken") evals.push(...(await brokenEvals(stepNumber, input, contentRoot)));
  if (!only || only === "participants" || only === "judge") {
    if (!step.skill) throw new Error(`step ${stepNumber} has no skill in its frontmatter: participant evals need one`);
    const levels: Level[] = only === "judge" ? ["contract"] : ["seed", "contract", "own"];
    console.log(`Building ${levels.length} participant(s) with claude -p (logs: ${logs})…`);
    const runs = await Promise.all(levels.map((l) => participant(l, step, steps, input, contentRoot, logs)));
    if (only !== "judge") evals.push(...runs.map((r) => r.result));
    const contract = runs.find((r) => r.result.name === "contract");
    if (only !== "participants") {
      const start = Date.now();
      if (!contract?.sandbox || !contract.gate) {
        evals.push({ kind: "judge", name: "3× same sandbox", expected: "same stars", actual: "no contract-level skill to judge", ok: false, ms: 0 });
      } else {
        const more = await Promise.all([2, 3].map((n) => gateOnce(step, steps, contentRoot, contract.sandbox!, join(logs, `contract-gate-${n}.json`))));
        const stars = [contract.gate.stars, ...more.map((g) => g.stars)];
        evals.push({
          kind: "judge",
          name: "3× same sandbox",
          expected: "same stars",
          actual: stars.every((s) => s === stars[0]) ? "agree" : "disagree",
          ok: stars.every((s) => s === stars[0]),
          stars,
          ms: Date.now() - start,
          sandbox: contract.sandbox,
        });
      }
    }
  }

  const report = makeReport(stepNumber, contentRoot, cli, startedAt, evals);
  const file = writeReport(report);
  console.log(`\n${table(report)}\nReport: ${file}`);
  return exitCode(report);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exit(await main(process.argv.slice(2)));
}
