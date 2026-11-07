// The model-free half of the eval harness (design D10, spec dojo-evals): per-step input, temp
// sandboxes outside the repo, broken-state evals and the report.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runGate } from "../gates/run";
import { applyFreeze, planFreeze } from "../tools/checkpoint";
import { freezePhase, loadSteps, type Step } from "../tools/content";
import { applyRescue, planRescue } from "../tools/rescue";

export const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const repoDir = resolve(dojoDir, "..");

/** A deliberate break of a passing sandbox: the gate must then fail `expect`. */
export type Mutation = { name: string; expect: string; apply: (sandbox: string, prefix: string) => void };
/** A change the contract allows: the gate must still PASS on the changed reference. */
export type Variation = { name: string; apply: (sandbox: string, prefix: string) => void };

/**
 * A simulated participant's level: the seed prompt alone, plus the band Brief (`contract`), plus
 * the ⭐⭐ Améliorer text (`improve`), plus the ⭐⭐⭐ text with no rule of their own (`pasted`), plus
 * the ⭐⭐⭐ text and the step's own rule (`own`).
 */
export type Level = "seed" | "contract" | "improve" | "pasted" | "own";

/** The stars each level must earn unless the step narrows them (0 = FAIL). */
export const DEFAULT_EXPECT: Record<Level, number[]> = { seed: [0], contract: [1, 2], improve: [2], pasted: [2], own: [3] };

/**
 * A run of one level's skill on a mutated copy of the step's base: `mutate` changes the fresh
 * sandbox (the harness then commits it), the skill runs, and `check` returns what went wrong
 * since `base` (the commit after `mutate`), or null.
 */
export type Variant = { name: string; level: Level; mutate: (sandbox: string) => void; check: (sandbox: string, base: string) => string | null };

/** `evals/steps/NN.ts` exports `evals: StepEvals`. */
export type StepEvals = {
  /** Where a participant starts the step: the template, or the rescued state of an earlier step. */
  base: "template" | { rescued: number };
  /** `npm ci` in the sandbox (needed when the gate or the skill runs the tests). */
  install?: boolean;
  /** The ticket the skill is run on. */
  ticket: string;
  /** The own rule added at the `own` level: neither in the seed prompt nor in the contract. */
  ownRule: string;
  /** Narrows a level's expected stars (see `DEFAULT_EXPECT`). */
  expect?: Partial<Record<Level, number[]>>;
  variants?: Variant[];
  broken: Mutation[];
  /** Copies of the reference that must still PASS. */
  positive?: Variation[];
  /** Changes the base after the rescue, before the freeze (e.g. strips a rescued skill's lines). */
  prepare?: (sandbox: string) => void;
  /** The levels the step is played at, instead of `levelsOf` (e.g. no seed nor own at step 5). */
  levels?: Level[];
  /** Levels that build nothing: the skill the base already holds runs as is (step 5's ⭐). */
  runOnly?: Level[];
};

export const expectedStars = (input: Pick<StepEvals, "expect">, level: Level) => input.expect?.[level] ?? DEFAULT_EXPECT[level];

/** The levels a step is played at: `improve` and `pasted` only when the step has `## Améliorer` texts. */
export const levelsOf = (step: Pick<Step, "ameliorer">): Level[] => ["seed", "contract", ...(step.ameliorer ? (["improve", "pasted"] as const) : []), "own"];

/** The levels a step's evals play: its own list when it declares one, else `levelsOf`. */
export const stepLevels = (step: Pick<Step, "ameliorer">, input: Pick<StepEvals, "levels">): Level[] => input.levels ?? levelsOf(step);

const starText = (n: number) => (n === 0 ? "FAIL" : "⭐".repeat(n));
/** « FAIL », « ⭐ », « ⭐ or ⭐⭐ ». */
export const expectedText = (stars: number[]) => stars.map(starText).join(" or ");

export type EvalKind = "participant" | "judge" | "variant" | "broken";

export type EvalResult = {
  kind: EvalKind;
  name: string;
  expected: string;
  actual: string;
  ok: boolean;
  ms: number;
  stars?: number[];
  skillCreator?: boolean;
  /** A run-only level: nothing was built, the base's skill ran. */
  runOnly?: boolean;
  sandbox?: string;
  detail?: string;
};

export type Report = { step: number; contentRoot: string; cli: string; startedAt: string; ok: boolean; evals: EvalResult[] };

export const PREFIX = "ev";

export async function loadStepEvals(step: number): Promise<StepEvals> {
  const file = join(dojoDir, "evals/steps", `${String(step).padStart(2, "0")}.ts`);
  if (!existsSync(file)) throw new Error(`no eval input for step ${step} (${relative(dojoDir, file)})`);
  return ((await import(pathToFileURL(file).href)) as { evals: StepEvals }).evals;
}

/** True when `path` is the repository or inside it. */
export function insideRepo(path: string): boolean {
  const rel = relative(realpathSync(repoDir), realpathSync(path));
  return rel === "" || (!rel.startsWith("..") && !rel.startsWith("/"));
}

const git = (cwd: string, ...args: string[]) =>
  spawnSync("git", ["-c", "user.name=eval", "-c", "user.email=eval@dojo.local", ...args], { cwd, encoding: "utf8" });

/**
 * A fresh participant sandbox in the system temp folder, never inside the repo: a template copy,
 * its own git repo, then (for later steps) the rescue of the step before, its dependencies, and
 * for a `freeze` step the plan commit the dojo makes before the brief.
 */
export function makeSandbox(input: Pick<StepEvals, "base" | "install" | "prepare">, contentRoot: string, label: string, freeze?: { ticket: string; phase: string }): string {
  const sandbox = mkdtempSync(join(tmpdir(), `dojo-eval-${label}-`));
  if (insideRepo(sandbox)) throw new Error(`eval sandbox ${sandbox} is inside the repository`);
  cpSync(join(dojoDir, "sandbox-template"), sandbox, { recursive: true, filter: (src) => !src.includes("node_modules") });
  git(sandbox, "init", "-q");
  git(sandbox, "add", "-A");
  git(sandbox, "commit", "-q", "-m", "initial catalog app");
  if (input.base !== "template") applyRescue(planRescue({ step: input.base.rescued, prefix: PREFIX, sandbox, contentRoot }));
  if (input.install) {
    const ci = spawnSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: sandbox, encoding: "utf8" });
    if (ci.status !== 0) throw new Error(`npm ci failed in ${sandbox}: ${ci.stderr}`);
  }
  input.prepare?.(sandbox);
  if (freeze) applyFreeze(planFreeze({ sandbox, ticket: freeze.ticket, prefix: PREFIX, phase: freeze.phase }));
  return sandbox;
}

/** How a step's sandboxes are frozen: `{ ticket, phase }` for a `freeze` step, else nothing. */
export function freezeOf(step: number, contentRoot: string): { ticket: string; phase: string } | undefined {
  const steps = loadSteps(contentRoot);
  const s = steps.find((x) => x.step === step);
  return s?.freeze && s.ticket ? { ticket: s.ticket, phase: freezePhase(steps, step) } : undefined;
}

/** The step's reference result: the participant's base with the step itself rescued. */
export function referenceSandbox(step: number, input: StepEvals, contentRoot: string): string {
  const sandbox = makeSandbox(input, contentRoot, "reference", freezeOf(step, contentRoot));
  applyRescue(planRescue({ step, prefix: PREFIX, sandbox, contentRoot }));
  return sandbox;
}

/** Each mutation on its own copy of the reference: the runner must FAIL with the named check. */
export async function brokenEvals(step: number, input: StepEvals, contentRoot: string): Promise<EvalResult[]> {
  const reference = referenceSandbox(step, input, contentRoot);
  const results: EvalResult[] = [];
  const baseline = await runGate(step, reference, PREFIX, contentRoot);
  results.push({
    kind: "broken",
    name: "reference (unbroken)",
    expected: "PASS",
    actual: "error" in baseline ? `error: ${baseline.error}` : baseline.verdict,
    ok: !("error" in baseline) && baseline.verdict === "PASS",
    ms: 0,
    detail: "error" in baseline ? undefined : baseline.checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.msg}`).join("; ") || undefined,
  });
  for (const variation of input.positive ?? []) {
    const start = Date.now();
    const copy = mkdtempSync(join(tmpdir(), `dojo-eval-positive-`));
    cpSync(reference, copy, { recursive: true });
    variation.apply(copy, PREFIX);
    const result = await runGate(step, copy, PREFIX, contentRoot);
    const failed = "error" in result ? [] : result.checks.filter((c) => !c.ok);
    results.push({
      kind: "broken",
      name: `${variation.name} (allowed)`,
      expected: "PASS",
      actual: "error" in result ? `error: ${result.error}` : result.verdict === "PASS" ? "PASS" : `FAIL ${failed.map((c) => c.id).join(", ")}`,
      ok: !("error" in result) && result.verdict === "PASS",
      ms: Date.now() - start,
      detail: failed.map((c) => `${c.id}: ${c.msg}`).join("; ") || undefined,
    });
  }
  for (const mutation of input.broken) {
    const start = Date.now();
    const copy = mkdtempSync(join(tmpdir(), `dojo-eval-broken-`));
    cpSync(reference, copy, { recursive: true });
    mutation.apply(copy, PREFIX);
    const result = await runGate(step, copy, PREFIX, contentRoot);
    const failed = "error" in result ? [] : result.checks.filter((c) => !c.ok).map((c) => c.id);
    const actual = "error" in result ? `error: ${result.error}` : result.verdict === "PASS" ? "PASS" : `FAIL ${failed.join(", ")}`;
    results.push({
      kind: "broken",
      name: mutation.name,
      expected: `FAIL ${mutation.expect}`,
      actual,
      ok: !("error" in result) && result.verdict === "FAIL" && failed.includes(mutation.expect),
      ms: Date.now() - start,
    });
  }
  return results;
}

const stars = (n: number) => (n > 0 ? "⭐".repeat(n) : "0");

/** One line per eval, then the overall verdict. */
export function table(report: Report): string {
  const rows = report.evals.map((e) => [
    e.ok ? "✓" : "✗",
    e.kind,
    e.name,
    e.expected,
    e.stars ? `${e.actual} (${e.stars.map(stars).join(" · ")})` : e.actual,
    e.runOnly ? "run-only" : e.skillCreator === undefined ? "" : e.skillCreator ? "skill-creator" : "direct",
    `${Math.round(e.ms / 1000)}s`,
    e.kind === "participant" ? (e.detail ?? "") : "",
  ]);
  const head = ["", "kind", "eval", "expected", "actual", "built with", "time", "detail"];
  const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => [...r[i]].length)));
  const line = (cells: string[]) => cells.map((c, i) => c + " ".repeat(widths[i] - [...c].length)).join("  ").trimEnd();
  const failed = report.evals.filter((e) => !e.ok).length;
  return [
    `Step ${report.step} (${report.contentRoot}), claude ${report.cli}`,
    line(head),
    ...rows.map(line),
    "",
    failed ? `${failed} expectation(s) failed.` : "All expectations met.",
  ].join("\n");
}

export function makeReport(step: number, contentRoot: string, cli: string, startedAt: string, evals: EvalResult[]): Report {
  return { step, contentRoot, cli, startedAt, ok: evals.length > 0 && evals.every((e) => e.ok), evals };
}

export const exitCode = (report: Report) => (report.ok ? 0 : 1);

/** Writes `evals/reports/<step>-<timestamp>.json` and returns its path. */
export function writeReport(report: Report): string {
  const file = join(dojoDir, "evals/reports", `${report.step}-${report.startedAt.replace(/[:.]/g, "-")}.json`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
  return file;
}
