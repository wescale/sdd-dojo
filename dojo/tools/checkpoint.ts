// Freeze and replay (D4 of add-step-2-implement and add-step-3-review): the dojo commits the
// sandbox before a `freeze` step's brief, with a subject naming the step before (`dojo: plan T1`
// before step 2, `dojo: implement T1` before step 3), and 🔄 Rejouer brings the sandbox back to
// that commit so an improved skill can run again on the same base. The factory (`.claude/skills/`, `.claude/agents/`) is ignored
// by git, so neither touches it. Plan first, then apply: the band shows the plan before anything
// changes.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MINE } from "../gates/lib/files";
import { freezeSubject } from "../gates/lib/implement";

/** What git must ignore so the factory stays out of the app's history. */
export const FACTORY_IGNORES = [".claude/skills/", ".claude/agents/"];
/** `git clean` keeps the folders rescue sets aside. */
const KEEP_MINE = `*${MINE}/`;

const git = (sandbox: string, args: string[], name = "dojo") =>
  spawnSync("git", ["-c", `user.name=${name}`, "-c", `user.email=${name}@dojo.local`, ...args], { cwd: sandbox, encoding: "utf8" });

function ok(sandbox: string, args: string[], name?: string): string {
  const r = git(sandbox, args, name);
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
}

const outLines = (out: string) => out.split("\n").map((l) => l.trimEnd()).filter(Boolean);

export type FreezePlan = {
  sandbox: string;
  ticket: string;
  prefix: string;
  /** The skill of the step before, which the commit closes: `plan`, `implement`… */
  phase: string;
  /** `dojo: <phase> <TICKET>`. */
  subject: string;
  /** `.gitignore` lines to add (sandboxes set up before the factory was ignored). */
  ignoreAdd: string[];
  /** Factory paths git still tracks: untracked from the index, kept on disk. */
  untrack: string[];
  /** What the commit will hold (`git status --short` lines); empty means an empty commit. */
  changes: string[];
  /** The commands as the participant would type them, from `sandbox/`. */
  commands: string[];
};

export function planFreeze(input: { sandbox: string; ticket: string; prefix: string; phase?: string }): FreezePlan {
  const opts = { ...input, phase: input.phase ?? "plan" };
  const { sandbox } = opts;
  if (!existsSync(join(sandbox, ".git"))) throw new Error(`${sandbox} is not a git repository`);
  const gitignore = join(sandbox, ".gitignore");
  const present = new Set(existsSync(gitignore) ? readFileSync(gitignore, "utf8").split(/\r?\n/).map((l) => l.trim()) : []);
  const ignoreAdd = FACTORY_IGNORES.filter((l) => !present.has(l) && !present.has(l.replace(/\/$/, "")));
  const untrack = outLines(ok(sandbox, ["ls-files", "--", ...FACTORY_IGNORES.map((l) => l.replace(/\/$/, ""))]));
  const changes = outLines(ok(sandbox, ["status", "--short", "--untracked-files=all"])).filter((l) => !l.slice(3).split("/").includes(MINE));
  const subject = freezeSubject(opts.phase, opts.ticket);
  const commands = [
    ...ignoreAdd.map((l) => `echo '${l}' >> .gitignore`),
    ...(untrack.length ? [`git rm -r --cached -q ${FACTORY_IGNORES.map((l) => l.replace(/\/$/, "")).join(" ")}`] : []),
    "git add -A",
    `git commit --allow-empty -m "${subject}"`,
  ];
  return { ...opts, subject, ignoreAdd, untrack, changes, commands };
}

/** Commits the sandbox as the participant. Always a commit (empty when the tree is clean). Returns its hash. */
export function applyFreeze(plan: FreezePlan): string {
  const { sandbox } = plan;
  if (plan.ignoreAdd.length) {
    const file = join(sandbox, ".gitignore");
    const current = existsSync(file) ? readFileSync(file, "utf8") : "";
    appendFileSync(file, `${current && !current.endsWith("\n") ? "\n" : ""}${plan.ignoreAdd.join("\n")}\n`);
  }
  if (plan.untrack.length) ok(sandbox, ["rm", "-r", "--cached", "-q", "--ignore-unmatch", "--", ...FACTORY_IGNORES.map((l) => l.replace(/\/$/, ""))]);
  ok(sandbox, ["add", "-A"]);
  ok(sandbox, ["commit", "-q", "--allow-empty", "-m", plan.subject], plan.prefix);
  return ok(sandbox, ["rev-parse", "HEAD"]).trim();
}

export type ReplayPlan = {
  sandbox: string;
  ticket: string;
  commit: string;
  /** Untracked paths `git clean` will delete (`.mine/` and ignored files are kept). */
  deleted: string[];
  /** Tracked files whose changes since the plan commit are dropped. */
  reverted: string[];
  /** Commits after the plan commit that leave the history. */
  dropped: number;
  commands: string[];
};

export function planReplay(opts: { sandbox: string; ticket: string; commit: string }): ReplayPlan {
  const { sandbox, commit } = opts;
  if (git(sandbox, ["cat-file", "-e", `${commit}^{commit}`]).status !== 0) throw new Error(`le commit du plan ${commit.slice(0, 7)} est introuvable dans le sandbox`);
  // A path the frozen commit holds comes back with the reset (e.g. the `.sdd/changes/` an archive
  // emptied): it is not lost, so it is not listed.
  const inCommit = (path: string) => git(sandbox, ["cat-file", "-e", `${commit}:${path.replace(/\/$/, "")}`]).status === 0;
  const deleted = outLines(ok(sandbox, ["clean", "-n", "-d", "-e", KEEP_MINE]))
    .map((l) => l.replace(/^Would remove /, ""))
    .filter((p) => !inCommit(p));
  const reverted = outLines(ok(sandbox, ["diff", "--name-only", commit]));
  const dropped = Number(ok(sandbox, ["rev-list", "--count", `${commit}..HEAD`]).trim());
  const commands = [`git reset --hard ${commit.slice(0, 7)}`, `git clean -fd -e '${KEEP_MINE}'`];
  return { ...opts, deleted, reverted, dropped, commands };
}

/** Back to the frozen commit: tracked files reset, untracked ones removed, factory and `.mine/` kept. */
export function applyReplay(plan: ReplayPlan): void {
  ok(plan.sandbox, ["reset", "-q", "--hard", plan.commit]);
  ok(plan.sandbox, ["clean", "-q", "-f", "-d", "-e", KEEP_MINE]);
}
