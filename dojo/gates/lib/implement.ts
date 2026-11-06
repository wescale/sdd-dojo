// The implement contract (design §8.2, D3 of add-step-2-implement) on a sandbox, as data: gate 02
// and the reference checker format these findings in their own words, so both share one
// definition of "implemented".
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MINE } from "./files";
import { parseTasks, type Task } from "./parsers";

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const TEMPLATE_DIR = join(dojoDir, "sandbox-template");

const run = (cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = {}) =>
  spawnSync(cmd, args, { cwd, env: { ...process.env, NO_COLOR: "1", ...env }, encoding: "utf8" });
const git = (sandbox: string, args: string[]) => run("git", args, sandbox);
const lines = (out: string) => out.split("\n").map((l) => l.trim()).filter(Boolean);
const outsideMine = (path: string) => !path.split("/").includes(MINE);

/**
 * The subject of the commit the dojo makes before a `freeze` step's brief: `dojo: <phase> <ID>`,
 * where the phase is the skill of the step before (`plan` before step 2, `implement` before step 3).
 */
export const freezeSubject = (phase: string, ticket: string) => `dojo: ${phase} ${ticket.toUpperCase()}`;

/** The subject of the commit the dojo makes when it freezes a ticket's plan. */
export const planSubject = (ticket: string) => freezeSubject("plan", ticket);

const commitLog = (sandbox: string) => {
  const log = git(sandbox, ["log", "--format=%H %s"]);
  if (log.status !== 0) return null;
  return lines(log.stdout).map((l) => ({ sha: l.slice(0, l.indexOf(" ")), subject: l.slice(l.indexOf(" ") + 1) }));
};

/** The newest commit with this subject, or null (none, or not a git repo). */
export function frozenCommit(sandbox: string, subject: string): string | null {
  return commitLog(sandbox)?.find((c) => c.subject === subject)?.sha ?? null;
}

/**
 * The commit a phase gate counts from: the newest `dojo: <phase> <ID>` for the first phase found
 * in `phases` (newest phase first, e.g. review → implement → plan), else the root commit.
 */
export function phaseBase(sandbox: string, ticket: string, phases: string[]): { sha: string; subject: string | null } {
  for (const phase of phases) {
    const subject = freezeSubject(phase, ticket);
    const sha = frozenCommit(sandbox, subject);
    if (sha) return { sha, subject };
  }
  return { sha: rootCommit(sandbox) ?? "HEAD", subject: null };
}

/** The root commit of the sandbox, or null outside a git repo. */
export function rootCommit(sandbox: string): string | null {
  const roots = git(sandbox, ["rev-list", "--max-parents=0", "HEAD"]);
  return roots.status === 0 ? (lines(roots.stdout).pop() ?? null) : null;
}

/**
 * The commit a ticket's implementation starts from: the newest `dojo: plan <ID>` commit, or the
 * root commit when the sandbox never went through the freeze. Null outside a git repo.
 */
export function planCommit(sandbox: string, ticket: string): string | null {
  if (!commitLog(sandbox)) return null;
  return frozenCommit(sandbox, planSubject(ticket)) ?? rootCommit(sandbox);
}

/** Why a green `npm test` does not count: skipped or todo tests, or a `test` script that changed. */
export function npmTestProblem(summary: string, testScript: string | undefined, templateScript: string | undefined): string | null {
  if (/\b(?:skipped|todo)\b/i.test(summary)) return "some tests are skipped or todo";
  if (testScript !== templateScript) return `the test script is "${testScript}", the template's is "${templateScript}"`;
  return null;
}

export const testScript = (dir: string): string | undefined =>
  existsSync(join(dir, "package.json")) ? JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).scripts?.test : undefined;

export type NpmTestResult = {
  /** Exit 0. */
  passed: boolean;
  /** vitest's `Tests …` line, or the last line of stderr. */
  summary: string;
  /** Set when the run is green but does not count (see `npmTestProblem`). */
  problem: string | null;
  testScript: string | undefined;
  templateScript: string | undefined;
};

export function npmTest(sandbox: string, template = TEMPLATE_DIR): NpmTestResult {
  const result = run("npm", ["test"], sandbox);
  const summary = /Tests\s+(.+)/.exec(result.stdout)?.[1]?.trim() ?? result.stderr.trim().split("\n").slice(-1)[0] ?? "";
  const scripts = { testScript: testScript(sandbox), templateScript: testScript(template) };
  const passed = result.status === 0;
  return { passed, summary, problem: passed ? npmTestProblem(summary, scripts.testScript, scripts.templateScript) : null, ...scripts };
}

export type SuiteResult = {
  /** The suite ran and reported at least one test. */
  ran: boolean;
  total: number;
  /** Exit 0 with at least one test. */
  passed: boolean;
  /** Titles of the failing tests, never their code. */
  failed: string[];
  /** Why it did not run (the last line of stderr). */
  error: string | null;
};

type VitestReport = {
  numTotalTests?: number;
  numFailedTests?: number;
  testResults?: { assertionResults?: { title: string; status: string }[] }[];
};

/** Runs a hidden acceptance suite (`gates/acceptance/<name>.acceptance.test.ts`) on the sandbox. */
export function acceptanceSuite(sandbox: string, name: "t1" | "t3"): SuiteResult {
  const args = ["vitest", "run", "--config", "gates/acceptance/vitest.config.ts", "--reporter=json", name];
  const result = run("npx", args, dojoDir, { SANDBOX_PATH: sandbox });
  const start = result.stdout.indexOf("{");
  let report: VitestReport | undefined;
  try {
    report = start >= 0 ? JSON.parse(result.stdout.slice(start)) : undefined;
  } catch {
    report = undefined;
  }
  const total = report?.numTotalTests ?? 0;
  const failed = (report?.testResults ?? []).flatMap((f) => (f.assertionResults ?? []).filter((a) => a.status === "failed").map((a) => a.title));
  const ran = Boolean(report) && total > 0;
  return {
    ran,
    total,
    passed: ran && result.status === 0,
    failed,
    error: ran ? null : (result.stderr.trim().split("\n").slice(-1)[0] ?? "no output"),
  };
}

export const suiteOk = (s: SuiteResult) => s.passed;

/** Paths git sees as changed, staged or untracked (files, not folders), outside `.mine/`. */
export function dirtyPaths(sandbox: string): string[] {
  const status = git(sandbox, ["status", "--porcelain", "--untracked-files=all"]);
  if (status.status !== 0) return [];
  return status.stdout
    .split("\n")
    .filter((l) => l.length > 3)
    .map((l) => l.slice(3).replace(/^.* -> /, "").replace(/^"|"$/g, ""))
    .filter(outsideMine);
}

/** Files under `tests/` that differ from `base`: changed, removed, or new and not ignored. */
export function testsChanged(sandbox: string, base: string): string[] {
  const tracked = git(sandbox, ["diff", "--name-only", base, "--", "tests/"]);
  const untracked = git(sandbox, ["ls-files", "--others", "--exclude-standard", "--", "tests/"]);
  return [...new Set([...lines(tracked.stdout), ...lines(untracked.stdout)])].filter(outsideMine).sort();
}

export function commitsSince(sandbox: string, base: string): number {
  const count = git(sandbox, ["rev-list", "--count", `${base}..HEAD`]);
  return count.status === 0 ? Number(count.stdout.trim()) : 0;
}

/** What the files and git history show, without running anything slow. */
export type WorkFindings = {
  tasks: { count: number; unticked: Task[] };
  /** Under `tests/`, since `base`. */
  testsChanged: string[];
  /** Commits after `base`. */
  commits: number;
  dirty: string[];
};

export type ImplementFindings = WorkFindings & { npmTest: NpmTestResult; acceptance: SuiteResult };

/** The fast part of `implementFindings`: tasks, tests changed, commits and dirty paths. */
export function workFindings(sandbox: string, folder: string, base: string): WorkFindings {
  const tasksFile = join(folder, "tasks.md");
  const tasks = existsSync(tasksFile) ? parseTasks(readFileSync(tasksFile, "utf8")) : [];
  return {
    tasks: { count: tasks.length, unticked: tasks.filter((t) => !t.checked) },
    testsChanged: testsChanged(sandbox, base),
    commits: commitsSince(sandbox, base),
    dirty: dirtyPaths(sandbox),
  };
}

/**
 * The implement findings for the change `folder` of `sandbox` (a git repo), against `base`, the
 * commit the implementation started from. `suite` is the ticket's hidden acceptance suite, run
 * with the sandbox's `node_modules`.
 */
export function implementFindings(
  sandbox: string,
  folder: string,
  base: string,
  opts: { suite: "t1" | "t3"; template?: string },
): ImplementFindings {
  return {
    ...workFindings(sandbox, folder, base),
    npmTest: npmTest(sandbox, opts.template),
    acceptance: acceptanceSuite(sandbox, opts.suite),
  };
}

/** The verdict of each implement check, from the findings. */
export const implementOk = {
  ticked: (f: WorkFindings) => f.tasks.count > 0 && f.tasks.unticked.length === 0,
  testsChanged: (f: WorkFindings) => f.testsChanged.length > 0,
  npmTest: (f: ImplementFindings) => f.npmTest.passed && !f.npmTest.problem,
  acceptance: (f: ImplementFindings) => suiteOk(f.acceptance),
  committed: (f: WorkFindings) => f.commits >= 1,
  clean: (f: WorkFindings) => f.dirty.length === 0,
};
