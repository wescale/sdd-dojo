// Proves the hidden acceptance suites are right before any gate relies on them:
//   pristine template → RED, reference patches → GREEN, deliberately wrong variants → RED.
// Usage (from dojo/): npm run selftest:acceptance
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

type Suite = "t1" | "t3";
type Mutant = { name: string; file: string; edits: [from: string, to: string][]; suites: Suite[] };

const here = dirname(fileURLToPath(import.meta.url));
const dojoDir = resolve(here, "../..");
const template = join(dojoDir, "sandbox-template");

// Each edit must match exactly once in the patched copy, so a mutant can never silently be a no-op.
const MUTANTS: Mutant[] = [
  {
    name: "oldest-first sort",
    file: "src/lib/deploy-list.ts",
    edits: [["Date.parse(b.deployedAt) - Date.parse(a.deployedAt)", "Date.parse(a.deployedAt) - Date.parse(b.deployedAt)"]],
    suites: ["t1", "t3"],
  },
  {
    name: "limit clamped to 50 instead of rejected",
    file: "src/lib/deploy-list.ts",
    edits: [
      ["limit < 1 || limit > MAX_LIMIT)", "limit < 1)"],
      ["return limit;\n}", "return Math.min(limit, MAX_LIMIT);\n}"],
    ],
    suites: ["t1", "t3"],
  },
  {
    name: "400 instead of 404 for an unknown environment",
    file: "src/routes/deploys.ts",
    edits: [["throw notFound(`Environment", "throw invalidRequest(`Environment"]],
    suites: ["t1"],
  },
  {
    name: "exclusive date bounds",
    file: "src/routes/services.ts",
    edits: [
      ["time >= from", "time > from"],
      ["time <= to", "time < to"],
    ],
    suites: ["t3"],
  },
  {
    name: "T3 default limit of 20",
    file: "src/routes/services.ts",
    edits: [["const limit = parseLimit(req.query.limit);", "const limit = req.query.limit === undefined ? 20 : parseLimit(req.query.limit);"]],
    suites: ["t3"],
  },
];

let failures = 0;

function spawn(cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = {}) {
  return spawnSync(cmd, args, { cwd, env: { ...process.env, ...env }, encoding: "utf8" });
}

const run = (cmd: string, args: string[], cwd: string) => spawn(cmd, args, cwd).status === 0;

function must(ok: boolean, what: string): void {
  if (!ok) throw new Error(`setup failed: ${what}`);
}

function expect(label: string, green: boolean, expectGreen: boolean): void {
  const ok = green === expectGreen;
  if (!ok) failures += 1;
  const actual = green ? "GREEN" : "RED";
  const wanted = expectGreen ? "GREEN" : "RED";
  console.log(`${ok ? "✓" : "✗"} ${label.padEnd(64)} ${actual.padEnd(5)} (expected ${wanted})`);
}

/**
 * GREEN when every test passes. RED only when tests ran and some assertion failed, so a suite that
 * crashes (bad config, missing dependency) is reported as a setup error, never as an expected RED.
 */
function suite(sandbox: string, name: Suite): boolean {
  const args = ["vitest", "run", "--config", "gates/acceptance/vitest.config.ts", "--reporter=json", name];
  const result = spawn("npx", args, dojoDir, { SANDBOX_PATH: sandbox });
  const start = result.stdout.indexOf("{");
  const report = start >= 0 ? JSON.parse(result.stdout.slice(start)) : undefined;
  must(report?.numTotalTests > 0, `${name} suite did not run:\n${result.stderr}`);
  if (result.status === 0) return true;
  must(report.numFailedTests > 0, `${name} suite failed without a failing test:\n${result.stderr}`);
  return false;
}

const ownTests = (sandbox: string) => run("npm", ["test"], sandbox);

const sandbox = mkdtempSync(join(tmpdir(), "acceptance-selftest-"));
try {
  cpSync(template, sandbox, { recursive: true, filter: (src) => !src.includes("node_modules") });
  must(run("npm", ["ci", "--no-audit", "--no-fund"], sandbox), "npm ci in the template copy");

  expect("pristine template: T1 suite", suite(sandbox, "t1"), false);
  expect("pristine template: T3 suite", suite(sandbox, "t3"), false);

  must(run("git", ["apply", join(here, "reference/t1.patch")], sandbox), "git apply t1.patch");
  expect("reference T1: sandbox npm test", ownTests(sandbox), true);
  expect("reference T1: T1 suite", suite(sandbox, "t1"), true);
  expect("reference T1: T3 suite", suite(sandbox, "t3"), false);

  must(run("git", ["apply", join(here, "reference/t3.patch")], sandbox), "git apply t3.patch");
  expect("reference T1+T3: sandbox npm test", ownTests(sandbox), true);
  expect("reference T1+T3: T1 suite", suite(sandbox, "t1"), true);
  expect("reference T1+T3: T3 suite", suite(sandbox, "t3"), true);

  for (const mutant of MUTANTS) {
    const path = join(sandbox, mutant.file);
    const original = readFileSync(path, "utf8");
    let mutated = original;
    for (const [from, to] of mutant.edits) {
      must(mutated.split(from).length === 2, `mutant "${mutant.name}": "${from}" must match once`);
      mutated = mutated.replace(from, to);
    }
    writeFileSync(path, mutated);
    for (const name of mutant.suites) {
      expect(`mutant "${mutant.name}": ${name.toUpperCase()} suite`, suite(sandbox, name), false);
    }
    writeFileSync(path, original);
  }
} catch (error) {
  failures += 1;
  console.error(`✗ ${(error as Error).message}`);
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log(failures === 0 ? "\nAll acceptance self-tests passed." : `\n${failures} self-test(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
