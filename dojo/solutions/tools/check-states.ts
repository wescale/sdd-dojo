// Model-free check of the reference factory and the per-step sandbox snapshots.
// Usage (from dojo/): npm run solutions:check [-- --factory-only | --step <n> [--states <dir>]]
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  citedPaths,
  citesFile,
  needsYourCall,
  parseFrontmatter,
  parseReview,
  parseSpecDelta,
  parseTasks,
  scenarioVerdict,
  unmergedScenarios,
} from "./lib";

export type Check = { id: string; ok: boolean; msg: string };

const here = dirname(fileURLToPath(import.meta.url));
const solutionsDir = resolve(here, "..");
const dojoDir = resolve(solutionsDir, "..");
const template = join(dojoDir, "sandbox-template");

export const STEPS = [1, 2, 3, 4, 5, 6] as const;
export const EXCLUDES = [".git", ".claude", "node_modules"];

// Catalog names (fields, routes, files, error codes) that a generic factory has no reason to use.
// Matched as whole words (letters and digits around them), so "limits" or "deployment" stay
// allowed but "pre-release-notes" does not.
const FORBIDDEN = [
  "currentVersion", "lastDeployedAt", "deployedAt", "release-notes", "environments", "deploys", "limit",
  "not_found", "invalid_request", "/services", "seed.json", "billing-api", "catalog",
];
// What the step-5 ref-plan adds: the step-1 version must not hint at it, or a step-1 rescue
// spoils step 5.
const STEP1_PLAN_FORBIDDEN =
  /blind\s*-?spots?|downstream|consumers?|callers?|usages?|who reads|uncovered|not covered|no test covers|surprise|whole repo(?:sitory)?|repo-wide|scripts? and docs|every (?:place|file) that/i;
// Agents that ship with Claude Code: a factory may name them without the prefix.
const BUILTIN_AGENTS = new Set(["general-purpose", "Explore", "Plan"]);

const wordPattern = (word: string) =>
  new RegExp(`(?<![A-Za-z0-9])${word.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}(?![A-Za-z0-9])`, "i");

/** The component names (`ref-…`) a factory file refers to, without the `ref-<phase>` placeholder. */
function referencedComponents(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(/(?<![A-Za-z0-9])ref-[a-z0-9-]*[a-z0-9]/g)) {
    if (text[m.index + m[0].length] !== "<") found.add(m[0]);
  }
  return [...found];
}

/** Component name installed at a manifest target: `.claude/skills/ref-plan` → `ref-plan`. */
const installedName = (to: string) => basename(to).replace(/\.md$/, "");
/** The file that defines a manifest source: `SKILL.md` for a skill folder, the file for an agent. */
const definitionFile = (root: string, from: string) =>
  from.endsWith(".md") ? join(root, from) : join(root, from, "SKILL.md");

export type ManifestStep = { components: { from: string; to: string }[]; state: string };
export type Manifest = { steps: Record<string, ManifestStep> };

export const readManifest = (root: string): Manifest =>
  JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));

function walk(dir: string, skip: string[] = []): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => !skip.includes(name))
    .flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path, skip) : [path];
    });
}

const read = (path: string) => readFileSync(path, "utf8");

/** The skill and agent files of a factory tree, with the component name each one defines. */
function factoryFiles(root: string): { path: string; name: string }[] {
  const skillDirs = [join(root, "skills"), join(root, "overrides/step-5/skills")];
  const skills = skillDirs.flatMap((dir) =>
    existsSync(dir)
      ? readdirSync(dir).map((name) => ({ path: join(dir, name, "SKILL.md"), name }))
      : [],
  );
  const agents = walk(join(root, "agents"))
    .filter((p) => p.endsWith(".md"))
    .map((path) => ({ path, name: basename(path, ".md") }));
  return [...skills, ...agents];
}

/** Static checks on the reference skills, agents and manifest (no snapshot needed). */
export function checkFactory(root: string): Check[] {
  const checks: Check[] = [];
  const add = (id: string, ok: boolean, msg: string) => checks.push({ id, ok, msg });
  const files = factoryFiles(root);
  const names = new Set(files.map((f) => f.name));
  const rel = (p: string) => relative(root, p);

  for (const file of files) {
    if (!existsSync(file.path)) {
      add(`frontmatter:${rel(file.path)}`, false, "file is missing");
      continue;
    }
    const fm = parseFrontmatter(read(file.path))?.data;
    const problems = [
      fm?.name !== file.name && `name is "${fm?.name}", expected "${file.name}"`,
      !fm?.description && "description is empty",
      fm?.model !== "opus" && `model is "${fm?.model}", expected "opus"`,
    ].filter(Boolean);
    add(`frontmatter:${rel(file.path)}`, problems.length === 0, problems.join("; ") || "name, description, model: opus");
  }

  // Every `ref-` must start a known component name, so one substitution renames the whole factory.
  for (const file of files.filter((f) => existsSync(f.path))) {
    const text = read(file.path);
    const bad: string[] = [];
    for (const m of text.matchAll(/ref-[a-z0-9-]*/g)) {
      const before = text[m.index - 1] ?? " ";
      const token = m[0].replace(/-+$/, "");
      if (m[0] === "ref-" && text[m.index + 4] === "<") continue; // `ref-<phase>` placeholder
      if (text[m.index + m[0].length] === "<") continue;
      if (/[A-Za-z0-9]/.test(before)) bad.push(`"${before}${m[0]}" (inside a word)`);
      else if (!names.has(token)) bad.push(`${token} (no such component)`);
    }
    const renamed = text.replaceAll("ref-", "dp-");
    const renamedNames = new Set([...names].map((n) => n.replace(/^ref-/, "dp-")));
    for (const m of renamed.matchAll(/(?<![A-Za-z0-9])dp-[a-z0-9-]*[a-z0-9]/g)) {
      if (!renamedNames.has(m[0])) bad.push(`${m[0]} after renaming to dp-`);
    }
    // A component named without the prefix would survive the rename and dangle.
    for (const m of text.matchAll(/\.claude\/(?:skills|agents)\/([\w<>-]+)/g)) {
      if (!m[1].startsWith("ref-")) bad.push(`.claude/…/${m[1]} (no ref- prefix)`);
    }
    const named = [
      ...text.matchAll(/`([\w-]+)`\s+(?:sub)?(?:agent|skill)\b/g),
      ...text.matchAll(/subagent_type:\s*["'`]?([\w-]+)/g),
      ...text.matchAll(/\b(?:sub)?(?:agent|skill)\s+(?:named\s+["'`]?([\w-]+)|`([\w-]+)`)/gi),
    ].map((m) => m[1] ?? m[2]);
    for (const name of named) {
      if (!name.startsWith("ref-") && !BUILTIN_AGENTS.has(name)) bad.push(`${name} agent/skill (no ref- prefix)`);
    }
    if (!file.name.startsWith("ref-")) bad.push(`component name "${file.name}" lacks the ref- prefix`);
    add(`prefix:${rel(file.path)}`, bad.length === 0, bad.length ? `dangling: ${[...new Set(bad)].join(", ")}` : "renames cleanly to dp-");
  }

  for (const file of files.filter((f) => existsSync(f.path))) {
    const text = read(file.path);
    const hits = FORBIDDEN.filter((word) => wordPattern(word).test(text));
    add(`generic:${rel(file.path)}`, hits.length === 0, hits.length ? `mentions ${hits.join(", ")}` : "no Catalog knowledge");
  }

  const step1Plan = join(root, "skills/ref-plan/SKILL.md");
  if (existsSync(step1Plan)) {
    const text = read(step1Plan);
    const hit = text.includes("ref-blindspot") ? "ref-blindspot" : STEP1_PLAN_FORBIDDEN.exec(text)?.[0];
    add("step1-plan:no-blindspot", !hit, hit ? `step-1 ref-plan mentions "${hit}"` : "step-1 ref-plan stays blindspot-free");
    // Whatever the step-1 plan says, the step-5 plan says too: it only adds the blindspot pass.
    const override = join(root, "overrides/step-5/skills/ref-plan/SKILL.md");
    if (existsSync(override)) {
      const lines = new Set(read(override).split(/\r?\n/).map((l) => l.trim()));
      const extra = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !lines.has(l));
      add(
        "step1-plan:subset-of-step-5",
        extra.length === 0,
        extra.length ? `not in the step-5 ref-plan: ${extra.map((l) => l.slice(0, 50)).join(" | ")}` : "every line is in the step-5 ref-plan",
      );
    }
  }

  if (!existsSync(join(root, "manifest.json"))) {
    add("manifest", false, "manifest.json is missing");
  } else {
    const manifest = readManifest(root);
    // What rescue has installed at step N: the components of steps 1..N, a later `to` replacing an earlier one.
    const installed = new Map<string, string>();
    for (const step of STEPS) {
      const entry = manifest.steps?.[step];
      if (!entry) {
        add(`manifest:step-${step}`, false, "no entry");
        continue;
      }
      for (const c of entry.components) installed.set(installedName(c.to), c.from);
      // The installed name, the source name and the source's frontmatter name agree.
      const misnamed = entry.components.flatMap((c) => {
        const file = definitionFile(root, c.from);
        const declared = existsSync(file) ? parseFrontmatter(read(file))?.data.name : undefined;
        const source = basename(c.from, ".md");
        return installedName(c.to) === source && declared === source ? [] : [`${c.from} → ${c.to} (defines "${declared}")`];
      });
      // Before step 5 the step-1 plan is installed and the blindspot agent is not; step 5 adds both.
      const plan = installed.get("ref-plan");
      const sequence =
        step < 5
          ? [
              plan !== "skills/ref-plan" && `ref-plan comes from ${plan ?? "nowhere"}, expected skills/ref-plan`,
              installed.has("ref-blindspot") && "ref-blindspot is installed before step 5",
            ]
          : step === 5
            ? (["agents/ref-blindspot.md", "overrides/step-5/skills/ref-plan"] as const)
                .filter((from) => !entry.components.some((c) => c.from === from))
                .map((from) => `step 5 does not install ${from}`)
            : [];
      const unresolved = [...installed.values()].flatMap((from) => {
        const file = definitionFile(root, from);
        if (!existsSync(file)) return [];
        return referencedComponents(read(file))
          .filter((name) => !installed.has(name))
          .map((name) => `${name} (named in ${from})`);
      });
      add(
        `manifest:step-${step}:resolves`,
        unresolved.length === 0,
        unresolved.length ? `not installed by step ${step}: ${[...new Set(unresolved)].join(", ")}` : `${installed.size} component(s) installed, all references resolve`,
      );
      const missing = entry.components.filter((c) => !existsSync(join(root, c.from))).map((c) => c.from);
      const badTargets = entry.components
        .filter((c) => !/^\.claude\/(skills|agents)\/ref-/.test(c.to))
        .map((c) => c.to);
      const problems = [
        missing.length && `missing source ${missing.join(", ")}`,
        badTargets.length && `target outside .claude/{skills,agents}/ref-*: ${badTargets.join(", ")}`,
        misnamed.length && `names disagree: ${misnamed.join(", ")}`,
        ...sequence,
        entry.state !== `states/step-${step}` && `state is "${entry.state}"`,
      ].filter(Boolean);
      add(`manifest:step-${step}`, problems.length === 0, problems.join("; ") || `${entry.components.length} component(s), ${entry.state}`);
    }
  }
  return checks;
}

// ---------------------------------------------------------------------------------------------
// Snapshot checks

function spawn(cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = {}) {
  return spawnSync(cmd, args, { cwd, env: { ...process.env, ...env }, encoding: "utf8" });
}

const rsyncArgs = (from: string, to: string) => [
  "-a",
  "--delete",
  ...EXCLUDES.flatMap((e) => ["--exclude", e]),
  `${from.replace(/\/$/, "")}/`,
  `${to}/`,
];

/** Installs a state over a template copy that already has its `node_modules`. */
export function applyState(state: string, sandbox: string): void {
  const result = spawn("rsync", rsyncArgs(state, sandbox), dojoDir);
  if (result.status !== 0) throw new Error(`rsync failed: ${result.stderr}`);
}

function suite(sandbox: string, name: "t1" | "t3"): Check {
  const args = ["vitest", "run", "--config", "gates/acceptance/vitest.config.ts", "--reporter=json", name];
  const result = spawn("npx", args, dojoDir, { SANDBOX_PATH: sandbox });
  const start = result.stdout.indexOf("{");
  let report: { numTotalTests?: number; numFailedTests?: number } | undefined;
  try {
    report = start >= 0 ? JSON.parse(result.stdout.slice(start)) : undefined;
  } catch {
    report = undefined;
  }
  const ok = result.status === 0 && (report?.numTotalTests ?? 0) > 0;
  const msg = report
    ? `${(report.numTotalTests ?? 0) - (report.numFailedTests ?? 0)}/${report.numTotalTests} passed`
    : `did not run: ${result.stderr.trim().split("\n").slice(-1)[0]}`;
  return { id: `${name}-suite`, ok, msg };
}

/** Why a green `npm test` does not count: skipped or todo tests, or a `test` script that changed. */
export function npmTestProblem(summary: string, testScript: string | undefined, templateScript: string | undefined): string | null {
  if (/\b(?:skipped|todo)\b/i.test(summary)) return "some tests are skipped or todo";
  if (testScript !== templateScript) return `the test script is "${testScript}", the template's is "${templateScript}"`;
  return null;
}

const testScript = (dir: string): string | undefined =>
  existsSync(join(dir, "package.json")) ? JSON.parse(read(join(dir, "package.json"))).scripts?.test : undefined;

function npmTest(sandbox: string): Check {
  const result = spawn("npm", ["test"], sandbox);
  const summary = /Tests\s+(.+)/.exec(result.stdout)?.[1]?.trim() ?? result.stderr.trim().split("\n").slice(-1)[0] ?? "";
  const problem = result.status === 0 ? npmTestProblem(summary, testScript(sandbox), testScript(template)) : null;
  return { id: "npm-test", ok: result.status === 0 && !problem, msg: problem ? `${summary}: ${problem}` : summary };
}

const dirsMatching = (dir: string, re: RegExp) =>
  existsSync(dir) ? readdirSync(dir).filter((n) => re.test(n) && statSync(join(dir, n)).isDirectory()) : [];

/**
 * The plan contract (sdd-artifacts) on one change folder. `base` is the tree the plan was written
 * against: a path the plan does not create must exist there, and a path a ticked task creates
 * must exist in the sandbox.
 */
export function checkPlan(sandbox: string, folder: string, prefix: string, opts: { requireNoOpen: boolean; base: string }): Check[] {
  const checks: Check[] = [];
  const add = (id: string, ok: boolean, msg: string) => checks.push({ id: `${prefix}:${id}`, ok, msg });
  const file = (name: string) => join(folder, name);
  const missing = ["proposal.md", "spec-delta.md", "tasks.md"].filter((n) => !existsSync(file(n)));
  add("files", missing.length === 0, missing.length ? `missing ${missing.join(", ")}` : "proposal, spec-delta, tasks");
  if (missing.length) return checks;

  const call = needsYourCall(read(file("proposal.md")));
  add(
    "needs-your-call",
    call.found && call.body.length > 0 && call.unmarked.length === 0,
    !call.found
      ? "no `## Needs your call` heading"
      : call.unmarked.length
        ? `item(s) without [OPEN]/[DECIDED]: ${call.unmarked.map((l) => l.slice(0, 60)).join(" | ")}`
        : `${call.items.length} item(s)`,
  );
  if (opts.requireNoOpen) {
    const open = call.items.filter((i) => i.status === "OPEN");
    add("no-open", open.length === 0, open.length ? `still [OPEN]: ${open.map((i) => i.text).join(" | ")}` : "every item is [DECIDED]");
  }

  const delta = parseSpecDelta(read(file("spec-delta.md")));
  const titles = delta.scenarios.map((s) => s.title);
  const incomplete = delta.scenarios.filter((s) => !s.whens || !s.thens).map((s) => s.title);
  const dupes = titles.filter((t, i) => titles.indexOf(t) !== i);
  add("domain", Boolean(delta.domain), delta.domain ? `Domain: ${delta.domain}` : "no `Domain:` line");
  add(
    "scenarios",
    delta.scenarios.length >= 2 && !incomplete.length && !dupes.length,
    [
      `${delta.scenarios.length} scenario(s)`,
      incomplete.length && `without WHEN/THEN: ${incomplete.join(", ")}`,
      dupes.length && `duplicate titles: ${dupes.join(", ")}`,
    ]
      .filter(Boolean)
      .join("; "),
  );

  const tasksText = read(file("tasks.md"));
  const tasks = parseTasks(tasksText);
  const noCommand = tasks.filter((t) => !t.command).map((t) => `line ${t.line}`);
  const badBox = tasks.filter((t) => !t.wellFormed).map((t) => `line ${t.line}`);
  add(
    "tasks",
    tasks.length >= 3 && !noCommand.length && !badBox.length,
    [
      `${tasks.length} task(s)`,
      noCommand.length && `no command at ${noCommand.join(", ")}`,
      badBox.length && `not a - [ ] / - [x] box at ${badBox.join(", ")}`,
    ]
      .filter(Boolean)
      .join(", "),
  );
  const cited = citedPaths(tasksText);
  const invented = cited.filter((p) => !p.createdHere && !existsSync(join(opts.base, p.path))).map((p) => p.path);
  // An archived plan's own `.sdd/changes/…` paths have moved with it.
  const notCreated = cited
    .filter((p) => p.createdHere && tasks[p.task - 1]?.checked && !p.path.startsWith(".sdd/") && !existsSync(join(sandbox, p.path)))
    .map((p) => p.path);
  add(
    "paths",
    !invented.length && !notCreated.length,
    [
      invented.length && `not in the tree the plan started from: ${invented.join(", ")}`,
      notCreated.length && `ticked but never created: ${notCreated.join(", ")}`,
    ]
      .filter(Boolean)
      .join("; ") || `${cited.length} cited path(s) exist`,
  );
  return checks;
}

function checkImplemented(folder: string, prefix: string): Check[] {
  const tasks = existsSync(join(folder, "tasks.md")) ? parseTasks(read(join(folder, "tasks.md"))) : [];
  const unticked = tasks.filter((t) => !t.checked).map((t) => `line ${t.line}`);
  const notes = join(folder, "notes.md");
  const hasDeviations = existsSync(notes) && /^##\s+Deviations\b/im.test(read(notes));
  return [
    { id: `${prefix}:ticked`, ok: tasks.length > 0 && !unticked.length, msg: unticked.length ? `unticked at ${unticked.join(", ")}` : `${tasks.length} task(s) ticked` },
    { id: `${prefix}:notes`, ok: hasDeviations, msg: hasDeviations ? "notes.md with ## Deviations" : "notes.md missing or without ## Deviations" },
  ];
}

/** A path a finding cites exists in the sandbox, or in the archive once its change folder moved there. */
const existsInSandbox = (sandbox: string) => (path: string) => {
  if (existsSync(join(sandbox, path))) return true;
  const moved = /^\.sdd\/changes\/([^/]+)\/(.*)$/.exec(path);
  if (!moved) return false;
  const archive = join(sandbox, ".sdd/archive");
  return dirsMatching(archive, /^\d{4}-\d{2}-\d{2}-/).some((d) => d.endsWith(`-${moved[1]}`) && existsSync(join(archive, d, moved[2])));
};

function checkReview(sandbox: string, folder: string, prefix: string, opts: { archived: boolean }): Check[] {
  const reviewFile = join(folder, "review.md");
  if (!existsSync(reviewFile)) return [{ id: `${prefix}:review`, ok: false, msg: "review.md is missing" }];
  const titles = parseSpecDelta(read(join(folder, "spec-delta.md"))).scenarios.map((s) => s.title);
  return reviewChecks(read(reviewFile), titles, prefix, { archived: opts.archived, exists: existsInSandbox(sandbox) });
}

/**
 * The review record (sdd-artifacts) and how the loop ended. An archived change must end on a
 * clean pass; an open one may also stop after pass 3 with findings left.
 */
export function reviewChecks(
  text: string,
  titles: string[],
  prefix: string,
  opts: { archived: boolean; exists: (path: string) => boolean },
): Check[] {
  const passes = parseReview(text);
  const numbered = passes.every((p, i) => p.n === i + 1);
  const checks: Check[] = [
    {
      id: `${prefix}:passes`,
      ok: passes.length >= 1 && passes.length <= 3 && numbered,
      msg: `${passes.length} pass block(s)${numbered ? "" : `, numbered ${passes.map((p) => p.n).join(", ")}`}`,
    },
  ];
  for (const [i, pass] of passes.entries()) {
    // A fix may add the scenarios a finding asked for, so a pass with findings may lack a verdict
    // for a scenario that every later pass judges. The last pass judges them all.
    const later = passes.slice(i + 1);
    const addedLater = (t: string) =>
      pass.findings.length > 0 && later.length > 0 && later.every((p) => scenarioVerdict(p.body, t));
    const noVerdict = titles.filter((t) => !scenarioVerdict(pass.body, t) && !addedLater(t));
    const noFile = pass.findings.filter((f) => !citesFile(f.text, opts.exists)).map((f) => f.text.slice(0, 40));
    const contradicts = pass.saysNone && pass.findings.length > 0;
    const silent = !pass.saysNone && pass.findings.length === 0;
    // A [CRIT] means a scenario is not met, so at least one verdict must say KO.
    const critAllOk = pass.findings.some((f) => f.label === "CRIT") && !titles.some((t) => scenarioVerdict(pass.body, t) === "KO");
    checks.push({
      id: `${prefix}:pass-${pass.n}`,
      ok: !noVerdict.length && !noFile.length && !pass.unlabelled.length && !contradicts && !silent && !critAllOk,
      msg:
        [
          noVerdict.length && `no verdict for: ${noVerdict.join(", ")}`,
          noFile.length && `finding without an existing file: ${noFile.join(" | ")}`,
          critAllOk && "a [CRIT] finding next to all-OK verdicts",
          pass.unlabelled.length && `finding without a [CRIT]/[IMPT] label: ${pass.unlabelled.map((l) => l.slice(0, 40)).join(" | ")}`,
          contradicts && `"No findings." next to ${pass.findings.length} finding(s)`,
          silent && 'no findings and no "No findings." line',
        ]
          .filter(Boolean)
          .join("; ") || `${titles.length} verdict(s), ${pass.findings.length} finding(s)`,
    });
  }
  // The loop stops on a clean pass, or after pass 3: anything else is a loop that quit early. A
  // change with findings left after pass 3 waits for the author, so it is never archived.
  const last = passes[passes.length - 1];
  if (last) {
    const ko = titles.filter((t) => scenarioVerdict(last.body, t) === "KO");
    const clean = !ko.length && last.findings.length === 0;
    checks.push({
      id: `${prefix}:loop-end`,
      ok: clean || (passes.length === 3 && !opts.archived),
      msg: clean
        ? `pass ${last.n} is clean`
        : passes.length === 3
          ? `stopped after pass 3 with ${last.findings.length} finding(s), ${ko.length} KO${opts.archived ? ", yet archived" : ""}`
          : `pass ${last.n} has ${last.findings.length} finding(s) and ${ko.length} KO, but the loop stopped`,
    });
  }
  return checks;
}

function checkArchived(sandbox: string, id: string): Check[] {
  const sdd = join(sandbox, ".sdd");
  const archived = dirsMatching(join(sdd, "archive"), new RegExp(`^\\d{4}-\\d{2}-\\d{2}-${id}-`));
  const open = dirsMatching(join(sdd, "changes"), new RegExp(`^${id}-`));
  const checks: Check[] = [
    { id: `${id}:archived`, ok: archived.length === 1, msg: archived.length ? `.sdd/archive/${archived.join(", ")}` : `no .sdd/archive/<date>-${id}-*` },
    { id: `${id}:changes-empty`, ok: open.length === 0, msg: open.length ? `still in .sdd/changes: ${open.join(", ")}` : `no .sdd/changes/${id}-*` },
  ];
  if (archived.length !== 1) return checks;
  const folder = join(sdd, "archive", archived[0]);
  const delta = existsSync(join(folder, "spec-delta.md")) ? parseSpecDelta(read(join(folder, "spec-delta.md"))) : null;
  const specFile = delta?.domain ? join(sdd, "specs", delta.domain, "spec.md") : null;
  const spec = specFile && existsSync(specFile) ? read(specFile) : null;
  // Each delta scenario must be a `### Scenario:` block of the spec, exactly once, with the same
  // WHEN/THEN/AND lines.
  const missing = spec && delta ? unmergedScenarios(delta, spec) : [];
  checks.push({
    id: `${id}:spec-merged`,
    ok: Boolean(spec) && missing.length === 0,
    msg: !spec ? `no .sdd/specs/${delta?.domain ?? "<domain>"}/spec.md` : missing.length ? `missing, duplicated or with other WHEN/THEN lines: ${missing.join(", ")}` : `.sdd/specs/${delta?.domain}/spec.md has all ${delta?.scenarios.length} scenario(s)`,
  });
  return checks;
}

const changeFolder = (sandbox: string, id: string): string | null => {
  const found = dirsMatching(join(sandbox, ".sdd/changes"), new RegExp(`^${id}-`));
  return found.length === 1 ? join(sandbox, ".sdd/changes", found[0]) : null;
};

const archivedFolder = (sandbox: string, id: string): string | null => {
  const found = dirsMatching(join(sandbox, ".sdd/archive"), new RegExp(`^\\d{4}-\\d{2}-\\d{2}-${id}-`));
  return found.length === 1 ? join(sandbox, ".sdd/archive", found[0]) : null;
};

/** Files added, removed or changed between two trees, relative to them (the D6 folders excluded). */
function changedFiles(a: string, b: string): string[] {
  const files = (root: string) => new Set(walk(root, EXCLUDES).map((p) => relative(root, p)));
  const [before, after] = [files(a), files(b)];
  return [...new Set([...before, ...after])]
    .filter((p) => !before.has(p) || !after.has(p) || read(join(a, p)) !== read(join(b, p)))
    .sort();
}

/**
 * The changed files a plan or archive step may not touch. Step 1 plans T1 and step 5 plans T2:
 * only their change folder. Step 4 archives T1: its change folder moves to `.sdd/archive/` and
 * its domain spec is written.
 */
export function outOfScope(step: number, changed: string[], t1Domain: string | null): string[] {
  const allowed: Record<number, RegExp[]> = {
    1: [/^\.sdd\/changes\/t1-[^/]+\//],
    4: [/^\.sdd\/changes\/t1-[^/]+\//, /^\.sdd\/archive\/\d{4}-\d{2}-\d{2}-t1-[^/]+\//, ...(t1Domain ? [new RegExp(`^\\.sdd/specs/${t1Domain}/spec\\.md$`)] : [])],
    5: [/^\.sdd\/changes\/t2-[^/]+\//],
  };
  return changed.filter((p) => !(allowed[step] ?? []).some((re) => re.test(p)));
}

const PLAN_OR_ARCHIVE_STEPS = [1, 4, 5];

function testFilesChanged(sandbox: string): boolean {
  return walk(join(sandbox, "tests")).some((path) => {
    const original = join(template, relative(sandbox, path));
    return !existsSync(original) || read(original) !== read(path);
  });
}

/** The step contract (design §8.2, file-level part) on an installed sandbox. */
export function checkStep(step: number, sandbox: string, previousState?: string): Check[] {
  const checks: Check[] = [];
  const t1 = changeFolder(sandbox, "t1");
  const t1Archived = archivedFolder(sandbox, "t1");

  if (step <= 3) {
    const t1s = dirsMatching(join(sandbox, ".sdd/changes"), /^t1-/);
    checks.push({ id: "t1:folder", ok: t1s.length === 1, msg: t1s.length === 1 ? `.sdd/changes/${t1s[0]}` : `${t1s.length} folder(s) match .sdd/changes/t1-*` });
    if (!t1) return checks;
    checks.push(...checkPlan(sandbox, t1, "t1", { requireNoOpen: true, base: template }));
    if (step >= 2) {
      checks.push(...checkImplemented(t1, "t1"));
      checks.push({ id: "tests-changed", ok: testFilesChanged(sandbox), msg: "test files differ from the template" });
    }
    if (step >= 3) checks.push(...checkReview(sandbox, t1, "t1", { archived: false }));
  } else {
    checks.push(...checkArchived(sandbox, "t1"));
    if (t1Archived) checks.push(...checkImplemented(t1Archived, "t1-archived"), ...checkReview(sandbox, t1Archived, "t1-archived", { archived: true }));
  }

  // Plan and archive steps touch only their own part of `.sdd/`.
  const previous = previousState && existsSync(previousState) ? previousState : null;
  if (PLAN_OR_ARCHIVE_STEPS.includes(step) && previous) {
    const t1Delta = t1Archived && existsSync(join(t1Archived, "spec-delta.md")) ? parseSpecDelta(read(join(t1Archived, "spec-delta.md"))).domain : null;
    const extra = outOfScope(step, changedFiles(previous, sandbox), t1Delta);
    const base = step === 1 ? "the template" : `step ${step - 1}`;
    const scope = { 1: ".sdd/changes/t1-*", 4: "the T1 archive move and its domain spec", 5: ".sdd/changes/t2-*" }[step];
    checks.push({ id: "scope", ok: extra.length === 0, msg: extra.length ? `changed since ${base}: ${extra.slice(0, 3).join(", ")}${extra.length > 3 ? ", …" : ""}` : `only ${scope} differs from ${base}` });
  }

  if (step === 5) {
    const t2 = changeFolder(sandbox, "t2");
    checks.push({ id: "t2:folder", ok: Boolean(t2), msg: t2 ? relative(sandbox, t2) : "no single .sdd/changes/t2-* folder" });
    if (t2) {
      checks.push(...checkPlan(sandbox, t2, "t2", { requireNoOpen: false, base: previous ?? sandbox }));
      const open = needsYourCall(read(join(t2, "proposal.md"))).items.filter((i) => i.status === "OPEN");
      const hit = open.find((i) => i.text.includes("release-notes"));
      checks.push({ id: "t2:open-release-notes", ok: Boolean(hit), msg: hit ? `[OPEN] ${hit.text.slice(0, 80)}` : "no [OPEN] item mentions release-notes" });
    }
  }

  if (step === 6) {
    checks.push(...checkArchived(sandbox, "t3"));
    const t3 = archivedFolder(sandbox, "t3");
    if (t3) {
      checks.push(
        ...checkPlan(sandbox, t3, "t3", { requireNoOpen: true, base: previous ?? sandbox }),
        ...checkImplemented(t3, "t3"),
        ...checkReview(sandbox, t3, "t3", { archived: true }),
      );
      const cited = ["proposal.md", "spec-delta.md"].flatMap((n) =>
        existsSync(join(t3, n)) ? [...read(join(t3, n)).matchAll(/\.sdd\/specs\/[\w-]+\/spec\.md/g)].map((m) => m[0]) : [],
      );
      const real = [...new Set(cited)].filter((p) => existsSync(join(sandbox, p)));
      checks.push({
        id: "t3:cites-specs",
        ok: real.length > 0,
        msg: real.length ? `plan cites ${real.join(", ")}` : "neither proposal nor spec-delta cites an existing .sdd/specs/<domain>/spec.md",
      });
    }
  }

  if ([2, 3, 6].includes(step)) checks.push(npmTest(sandbox));
  if (step >= 2) checks.push(suite(sandbox, "t1"));
  if (step === 6) checks.push(suite(sandbox, "t3"));
  return checks;
}

// ---------------------------------------------------------------------------------------------
// CLI

function print(title: string, checks: Check[]): number {
  console.log(`\n${title}`);
  for (const c of checks) console.log(`${c.ok ? "✓" : "✗"} ${c.id.padEnd(52)} ${c.msg}`);
  return checks.filter((c) => !c.ok).length;
}

const HELP = `Checks the reference factory and the sandbox snapshots, without calling a model.

Usage (from dojo/):
  npm run solutions:check                         factory + every state under solutions/states/
  npm run solutions:check -- --factory-only       factory files and manifest only
  npm run solutions:check -- --step <n>           factory + state <n> (1-6)
  npm run solutions:check -- --step <n> --states <dir>
                                                  check <dir> as the state of step <n>

Prints one line per check and exits 1 if any check fails.`;

function main(argv: string[]): number {
  const arg = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  let failures = print("Factory", checkFactory(solutionsDir));
  if (argv.includes("--factory-only")) return failures;

  const only = arg("--step");
  const steps = only ? [Number(only)] : STEPS.filter((s) => existsSync(join(solutionsDir, `states/step-${s}`)));
  if (only && !STEPS.includes(Number(only) as (typeof STEPS)[number])) {
    console.error(`--step must be one of ${STEPS.join(", ")}`);
    return 1;
  }
  const override = arg("--states");
  if (override && !only) {
    console.error("--states needs --step");
    return 1;
  }
  if (!steps.length) {
    console.log("\nNo state under solutions/states/ yet.");
    return failures;
  }

  const sandbox = mkdtempSync(join(tmpdir(), "solutions-check-"));
  try {
    const copy = spawn("rsync", ["-a", "--exclude", "node_modules", `${template}/`, `${sandbox}/`], dojoDir);
    if (copy.status !== 0) throw new Error(`template copy failed: ${copy.stderr}`);
    const ci = spawn("npm", ["ci", "--no-audit", "--no-fund"], sandbox);
    if (ci.status !== 0) throw new Error(`npm ci failed: ${ci.stderr}`);
    for (const step of steps) {
      const state = override ? resolve(override) : join(solutionsDir, `states/step-${step}`);
      if (!existsSync(state)) {
        failures += print(`Step ${step}`, [{ id: "state", ok: false, msg: `${state} not found` }]);
        continue;
      }
      applyState(state, sandbox);
      const previous = step === 1 ? template : join(solutionsDir, `states/step-${step - 1}`);
      failures += print(`Step ${step} (${relative(process.cwd(), state) || "."})`, checkStep(step, sandbox, previous));
    }
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
  return failures;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log(HELP);
    process.exit(0);
  }
  const failures = main(process.argv.slice(2));
  console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}
