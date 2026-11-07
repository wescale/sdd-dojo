// Eval harness (design D10, D11, §14). Needs a local, logged-in `claude` CLI and runs real Opus
// sessions, except `--only broken`.
// Usage (from dojo/): npm run evals -- --step <n> [--content <root>] [--only participants|judge|broken] [--levels a,b]
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { runGate } from "../gates/run";
import type { GateResult } from "../gates/lib/types";
import { fill, loadSteps, type Step } from "../tools/content";
import { parseReply } from "../tools/dojo";
import { extractSessions } from "../tools/sessions";
import { gateFacts, initProgress, loadAchievements, recordGate } from "../tools/scoring";
import {
  brokenEvals,
  dojoDir,
  expectedStars,
  expectedText,
  freezeOf,
  exitCode,
  stepLevels,
  loadStepEvals,
  makeReport,
  makeSandbox,
  PREFIX,
  table,
  writeReport,
  type EvalResult,
  type Level,
  type StepEvals,
  type Variant,
} from "./lib";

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

/** False for a run-only level: nothing is built, the base's own skill runs as is. */
export const buildsAt = (input: Pick<StepEvals, "runOnly">, level: Level) => !input.runOnly?.includes(level);

/** The skills a sandbox holds (`.claude/skills/<name>/`), e.g. the base's before a build. */
export function installedSkills(sandbox: string): string[] {
  const dir = join(sandbox, ".claude/skills");
  return existsSync(dir) ? readdirSync(dir).filter((n) => statSync(join(dir, n)).isDirectory()) : [];
}

/**
 * Moves every drafted `skill-draft/ev-*` folder into `.claude/skills/`, as skill-creator would
 * have written it, and every `skill-draft/agents/*.md` into `.claude/agents/`. Another skill of
 * the factory (e.g. `ev-plan` at step 4) replaces the installed one: the additions asked to
 * change it. The step's own skill replaces the installed one only when the base already held it
 * (`baseSkills`, step 5 improves `ev-plan`); otherwise the installed one was written during the
 * build and is kept.
 */
export function installDrafts(sandbox: string, step: Pick<Step, "skill">, baseSkills: string[] = []): void {
  const drafts = join(sandbox, "skill-draft");
  const own = `${PREFIX}-${step.skill}`;
  const names = existsSync(drafts) ? readdirSync(drafts).filter((n) => n.startsWith(`${PREFIX}-`) && statSync(join(drafts, n)).isDirectory()) : [];
  for (const name of names) {
    const target = join(sandbox, ".claude/skills", name);
    if (existsSync(target)) {
      if (name === own && !baseSkills.includes(own)) continue;
      rmSync(target, { recursive: true, force: true });
    }
    mkdirSync(dirname(target), { recursive: true });
    renameSync(join(drafts, name), target);
  }
  const agents = join(drafts, "agents");
  if (existsSync(agents)) {
    for (const file of readdirSync(agents).filter((n) => n.endsWith(".md"))) {
      mkdirSync(join(sandbox, ".claude/agents"), { recursive: true });
      renameSync(join(agents, file), join(sandbox, ".claude/agents", file));
    }
  }
  rmSync(drafts, { recursive: true, force: true });
}

/**
 * What a participant at `level` pastes after « Mes ajouts : », verbatim from what the band shows:
 * the Brief (goal and contract lines), then the Améliorer texts, then the own rule.
 */
export function levelAdditions(step: Step, level: Level, input: Pick<StepEvals, "ownRule">): string[] {
  if (level === "seed") return [];
  const f = (l: string) => fill(l, PREFIX, step);
  const brief = step.band ? [f(step.band.goal), ...step.band.contract.map((c) => `- ${f(c)}`)] : step.contrat.map((c) => `- ${f(c)}`);
  const a = step.ameliorer;
  const two = a && (level === "improve" || level === "pasted" || level === "own") ? ["", ...a.two.map(f)] : [];
  const three = a && (level === "pasted" || level === "own") ? ["", ...a.three.map(f)] : [];
  const own = level === "own" ? [...(a ? [""] : []), `- ${input.ownRule}`] : [];
  return [...brief, ...two, ...three, ...own];
}

/** The brief's seed prompt with the level's additions in place of the « <Mes ajouts : …> » line. */
export function buildPrompt(step: Step, level: Level, input: Pick<StepEvals, "ownRule">): string {
  const additions = levelAdditions(step, level, input);
  const seed = fill(step.prompt, PREFIX, step)
    .split(/\r?\n/)
    .flatMap((line) => (/^<?(?:Mes ajouts|My additions)\s*:/.test(line) ? (additions.length ? ["Mes ajouts :", ...additions] : []) : [line]));
  // Without additions, the blank line the prompt keeps before « Mes ajouts » goes too.
  while (seed.at(-1) === "") seed.pop();
  return [
    ...seed,
    "",
    "You are running without a human: use skill-creator if it is available, otherwise write the skill",
    "file directly. Ask no questions, decide yourself and finish. Only create the skill: do not run it.",
    `Write the skill folder to ${draftDir(step)}/ (with its SKILL.md), not to .claude/skills/: writes`,
    "under .claude/ are not allowed in this session, and the folder is installed from there for you.",
    `If the additions ask to change another skill of .claude/skills/ (e.g. ${PREFIX}-plan), write that skill whole,`,
    `with its changes, to skill-draft/<its name>/ as well: it replaces the installed one.`,
    "An agent file goes to skill-draft/agents/<name>.md: it is installed under .claude/agents/.",
  ].join("\n");
}

const sessionArgs = (prompt: string) => [
  "-p", prompt,
  "--model", "opus",
  "--permission-mode", "acceptEdits",
  "--allowedTools", ALLOWED_TOOLS.join(","),
  "--output-format", "stream-json", "--verbose",
];

/** `DOJO_EVAL_DENY_SESSIONS=1` denies the judge its sessions command (best-effort check, task 7.1b). */
const denySessions = () => (process.env.DOJO_EVAL_DENY_SESSIONS === "1" ? ["--disallowedTools", "Bash(npx tsx tools/dojo.ts sessions *)"] : []);

/**
 * Runs dojo-gate headlessly on a sandbox and scores its reply as the conductor would. `since` is
 * when the sandbox was made: the judge reads the build sessions from then on.
 */
async function gateOnce(step: Step, steps: Step[], contentRoot: string, sandbox: string, since: string, log: string) {
  const skill = step.skill ? { skill: `${PREFIX}-${step.skill}` } : {};
  const input = JSON.stringify({ step: step.step, prefix: PREFIX, sandboxPath: sandbox, contentRoot, ...skill, since });
  // The agent saves its reply in the dojo state folder: give each run its own.
  const stateDir = mkdtempSync(join(tmpdir(), "dojo-eval-state-"));
  const run = await claude(["-p", input, "--agent", "dojo-gate", "--add-dir", sandbox, "--output-format", "json", ...denySessions()], dojoDir, log, { DOJO_STATE_DIR: stateDir });
  const saved = join(stateDir, "gate-reply.json");
  // What the conductor would record: the saved reply (the final message is only a fallback).
  const raw = existsSync(saved) ? readFileSync(saved, "utf8") : finalResult(run.stdout);
  const runner = (await runGate(step.step, sandbox, PREFIX, contentRoot)) as GateResult;
  const p = initProgress({ prefix: PREFIX, sandboxPath: sandbox, contentRoot, now: new Date().toISOString() }, steps);
  p.current.step = step.step;
  const g = recordGate(p, steps, parseReply(raw), runner, new Date().toISOString(), loadAchievements(), gateFacts(steps, step.step, sandbox));
  return { stars: g.stars, verdict: g.verdict, judgeDropped: g.judgeDropped, failed: g.checks.filter((c) => !c.ok).map((c) => c.id), ms: run.ms };
}

async function participant(level: Level, step: Step, steps: Step[], input: StepEvals, contentRoot: string, logs: string) {
  const start = Date.now();
  const since = new Date().toISOString();
  const sandbox = makeSandbox(input, contentRoot, level, freezeOf(step.step, contentRoot));
  const baseSkills = installedSkills(sandbox);
  const build = !buildsAt(input, level) ? null : await claude(sessionArgs(buildPrompt(step, level, input)), sandbox, join(logs, `${level}-build.jsonl`));
  if (build) installDrafts(sandbox, step, baseSkills);
  const skillDir = join(sandbox, ".claude/skills", `${PREFIX}-${step.skill}`);
  const expected = expectedStars(input, level);
  const how = build ? { skillCreator: usedSkillCreator(build.stdout) } : { runOnly: true };
  const base = { kind: "participant" as const, name: level, expected: expectedText(expected), sandbox, ...how };
  if (!existsSync(skillDir)) {
    const actual = build ? `no skill built (exit ${build.status})` : "no skill in the base";
    return { result: { ...base, actual, ok: expected.includes(0), ms: Date.now() - start }, sandbox: null, skillDir: null, since };
  }
  await claude(sessionArgs(`/${PREFIX}-${step.skill} ${input.ticket}`), sandbox, join(logs, `${level}-run.jsonl`));
  const gate = await gateOnce(step, steps, contentRoot, sandbox, since, join(logs, `${level}-gate-1.json`));
  const actual = gate.verdict === "FAIL" ? `FAIL ${gate.failed.join(", ")}` : `PASS`;
  const ok = expected.includes(gate.verdict === "FAIL" ? 0 : gate.stars);
  // What the judge's extract found, so a silent fallback (« no session ») shows in the report.
  const extract = extractSessions({ sandbox, skill: `${PREFIX}-${step.skill}`, since });
  const sessions = extract.reason ? `no session: ${extract.reason}` : `sessions: ${extract.sessions}`;
  const detail = [sessions, gate.judgeDropped].filter(Boolean).join("; ");
  const result: EvalResult = { ...base, actual, ok, stars: [gate.stars], ms: Date.now() - start, detail };
  return { result, sandbox, gate, skillDir, since };
}

/** One level's skill run on a mutated copy of the step's base, then the variant's check. */
async function variantEval(variant: Variant, skillDir: string | null, step: Step, input: StepEvals, contentRoot: string, logs: string): Promise<EvalResult> {
  const start = Date.now();
  const head = { kind: "variant" as const, name: `${variant.name} (${variant.level})`, expected: "check passes" };
  if (!skillDir) return { ...head, actual: `no ${variant.level}-level skill`, ok: false, ms: 0 };
  const sandbox = makeSandbox(input, contentRoot, `variant-${variant.name}`, freezeOf(step.step, contentRoot));
  cpSync(skillDir, join(sandbox, ".claude/skills", `${PREFIX}-${step.skill}`), { recursive: true });
  variant.mutate(sandbox);
  const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=eval", "-c", "user.email=eval@dojo.local", ...args], { cwd: sandbox, encoding: "utf8" });
  git("add", "-A");
  git("commit", "-q", "--allow-empty", "-m", `eval: ${variant.name}`);
  const base = git("rev-parse", "HEAD").stdout.trim();
  await claude(sessionArgs(`/${PREFIX}-${step.skill} ${input.ticket}`), sandbox, join(logs, `variant-${variant.name}-run.jsonl`));
  const problem = variant.check(sandbox, base);
  return { ...head, actual: problem ?? "check passes", ok: !problem, ms: Date.now() - start, sandbox };
}

async function main(argv: string[]): Promise<number> {
  const arg = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const stepNumber = Number(arg("--step"));
  const contentRoot = arg("--content") ?? ".";
  const only = arg("--only");
  const pick = arg("--levels")?.split(",");
  if (!Number.isInteger(stepNumber) || (only && !["participants", "judge", "broken"].includes(only))) {
    console.error("usage: run.ts --step <n> [--content <root>] [--only participants|judge|broken] [--levels a,b]");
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
    // `--levels` keeps some participant levels only (e.g. `own` for the best-effort checks).
    const levels: Level[] = only === "judge" ? ["contract"] : stepLevels(step, input).filter((l) => !pick || pick.includes(l));
    console.log(`Building ${levels.length} participant(s) with claude -p (logs: ${logs})…`);
    const runs = await Promise.all(levels.map((l) => participant(l, step, steps, input, contentRoot, logs)));
    if (only !== "judge") evals.push(...runs.map((r) => r.result));
    const contract = runs.find((r) => r.result.name === "contract");
    // Variants run while the judge is asked again.
    const variants =
      only === "judge"
        ? Promise.resolve([])
        : Promise.all((input.variants ?? []).filter((v) => levels.includes(v.level)).map((v) => variantEval(v, runs.find((r) => r.result.name === v.level)?.skillDir ?? null, step, input, contentRoot, logs)));
    if (only !== "participants") {
      const start = Date.now();
      if (!contract?.sandbox || !contract.gate) {
        evals.push({ kind: "judge", name: "3× same sandbox", expected: "same stars", actual: "no contract-level skill to judge", ok: false, ms: 0 });
      } else {
        const more = await Promise.all([2, 3].map((n) => gateOnce(step, steps, contentRoot, contract.sandbox!, contract.since, join(logs, `contract-gate-${n}.json`))));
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
    evals.push(...(await variants));
  }

  const report = makeReport(stepNumber, contentRoot, cli, startedAt, evals);
  const file = writeReport(report);
  console.log(`\n${table(report)}\nReport: ${file}`);
  return exitCode(report);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exit(await main(process.argv.slice(2)));
}
