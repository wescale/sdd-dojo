// « Sauve-moi » (design D6): plan first, then install the reference factory under the
// participant's prefix, set their files aside in `.mine/step-N/`, apply the snapshot and commit.
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { walk } from "../gates/lib/files";
import { contentDir } from "../gates/run";

/** Never touched by the snapshot: the sandbox's git, factory, dependencies and set-aside files. */
const KEEP = [".git", ".claude", "node_modules", ".gitkeep"];

type Manifest = { steps: Record<string, { components: { from: string; to: string }[]; state: string }> };

export type RescuePlan = {
  step: number;
  prefix: string;
  sandbox: string;
  solutions: string;
  state: string;
  /** Free folder for this rescue: `.mine/step-N`, or `.mine/step-N-2` if a former one exists. */
  mineDir: string;
  /** Final components: sandbox target → solutions source. */
  components: { from: string; to: string }[];
  /** Participant paths (component targets) that move to `mineDir`. */
  moved: string[];
  /** Snapshot sync: files replaced, removed or added in the sandbox. */
  overwrite: string[];
  remove: string[];
  add: string[];
};

export const solutionsDir = (contentRoot: string) => join(contentDir(contentRoot), "solutions");

export function readNote(contentRoot: string, step: number): string | null {
  const file = join(solutionsDir(contentRoot), "notes", `step-${step}.md`);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
}

const rename = (text: string, prefix: string) => text.replaceAll("ref-", `${prefix}-`);

/** Every file under a component source (a folder or one file), relative to it ("" for a file). */
const filesOf = (path: string) => (statSync(path).isDirectory() ? walk(path).map((f) => relative(path, f)) : [""]);

/** True when the sandbox already holds exactly what installing the component would write. */
function sameAsInstalled(source: string, target: string, prefix: string): boolean {
  if (!existsSync(target)) return false;
  const want = filesOf(source);
  const have = statSync(target).isDirectory() ? walk(target).map((f) => relative(target, f)) : [""];
  if (want.length !== have.length || want.some((f) => !have.includes(f))) return false;
  return want.every((f) => readFileSync(join(target, rename(f, prefix)), "utf8") === rename(readFileSync(join(source, f), "utf8"), prefix));
}

export function planRescue(opts: { step: number; prefix: string; sandbox: string; contentRoot: string }): RescuePlan {
  const solutions = solutionsDir(opts.contentRoot);
  const manifest = JSON.parse(readFileSync(join(solutions, "manifest.json"), "utf8")) as Manifest;
  const entry = manifest.steps[opts.step];
  if (!entry) throw new Error(`no rescue for step ${opts.step} in ${solutions}/manifest.json`);
  if (!existsSync(join(opts.sandbox, ".git"))) throw new Error(`${opts.sandbox} is not a git repository`);

  // Steps 1..N in order; a later component with the same target replaces an earlier one.
  const targets = new Map<string, string>();
  for (const key of Object.keys(manifest.steps).map(Number).filter((n) => n <= opts.step).sort((a, b) => a - b)) {
    for (const c of manifest.steps[key].components) targets.set(rename(c.to, opts.prefix), c.from);
  }
  const components = [...targets].map(([to, from]) => ({ from, to }));
  const moved = components
    .filter((c) => existsSync(join(opts.sandbox, c.to)) && !sameAsInstalled(join(solutions, c.from), join(opts.sandbox, c.to), opts.prefix))
    .map((c) => c.to);

  const state = join(solutions, entry.state);
  const files = (root: string) => new Set(walk(root, KEEP).map((p) => relative(root, p)));
  const [want, have] = [files(state), files(opts.sandbox)];
  const differs = (p: string) => !readFileSync(join(state, p)).equals(readFileSync(join(opts.sandbox, p)));
  const overwrite = [...want].filter((p) => have.has(p) && differs(p)).sort();
  const remove = [...have].filter((p) => !want.has(p)).sort();
  const add = [...want].filter((p) => !have.has(p)).sort();

  let mineDir = `.mine/step-${opts.step}`;
  for (let n = 2; existsSync(join(opts.sandbox, mineDir)); n++) mineDir = `.mine/step-${opts.step}-${n}`;
  return { step: opts.step, prefix: opts.prefix, sandbox: opts.sandbox, solutions, state, mineDir, components, moved, overwrite, remove, add };
}

/** Moves a sandbox path into the plan's `.mine/` folder, at the same relative path. */
function setAside(plan: RescuePlan, path: string): void {
  const to = join(plan.sandbox, plan.mineDir, path);
  mkdirSync(dirname(to), { recursive: true });
  renameSync(join(plan.sandbox, path), to);
}

function install(plan: RescuePlan, from: string, to: string): void {
  const source = join(plan.solutions, from);
  const target = join(plan.sandbox, to);
  rmSync(target, { recursive: true, force: true });
  for (const file of filesOf(source)) {
    const dest = file ? join(target, rename(file, plan.prefix)) : target;
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, rename(readFileSync(file ? join(source, file) : source, "utf8"), plan.prefix));
  }
}

const git = (sandbox: string, args: string[], name = "dojo") =>
  spawnSync("git", ["-c", `user.name=${name}`, "-c", `user.email=${name}@dojo.local`, ...args], { cwd: sandbox, encoding: "utf8" });

/** Runs the plan. Returns the sandbox paths now kept under `mineDir`. */
export function applyRescue(plan: RescuePlan): string[] {
  for (const path of plan.moved) setAside(plan, path);
  for (const c of plan.components) install(plan, c.from, c.to);
  for (const path of [...plan.overwrite, ...plan.remove]) setAside(plan, path);
  for (const path of [...plan.overwrite, ...plan.add]) {
    mkdirSync(dirname(join(plan.sandbox, path)), { recursive: true });
    cpSync(join(plan.state, path), join(plan.sandbox, path));
  }
  removeEmptyDirs(plan.sandbox, plan.remove);

  const exclude = join(plan.sandbox, ".git/info/exclude");
  const current = existsSync(exclude) ? readFileSync(exclude, "utf8") : "";
  if (!current.split(/\r?\n/).includes(".mine/")) {
    mkdirSync(dirname(exclude), { recursive: true });
    appendFileSync(exclude, `${current && !current.endsWith("\n") ? "\n" : ""}.mine/\n`);
  }
  const add = git(plan.sandbox, ["add", "-A"]);
  if (add.status !== 0) throw new Error(`git add failed: ${add.stderr}`);
  if (git(plan.sandbox, ["diff", "--cached", "--quiet"]).status !== 0) {
    const commit = git(plan.sandbox, ["commit", "-q", "-m", `dojo: rescue step ${plan.step}`], plan.prefix);
    if (commit.status !== 0) throw new Error(`git commit failed: ${commit.stderr}`);
  }
  return [...plan.moved, ...plan.overwrite, ...plan.remove];
}

/** Drops the folders that removing files left empty. */
function removeEmptyDirs(sandbox: string, removed: string[]): void {
  const dirs = [...new Set(removed.map((p) => dirname(p)))].sort((a, b) => b.length - a.length);
  for (let dir of dirs) {
    while (dir && dir !== ".") {
      const abs = join(sandbox, dir);
      if (!existsSync(abs) || readdirSync(abs).length) break;
      rmSync(abs, { recursive: true });
      dir = dirname(dir);
    }
  }
}
