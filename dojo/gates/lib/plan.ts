// The plan contract (sdd-artifacts) on one change folder, as data: gate 01 and the reference
// checker format these findings in their own words, so both share one definition of "passing".
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { citedPaths, needsYourCall, parseSpecDelta, parseTasks, type CallItem, type Task } from "./parsers";

export const PLAN_FILES = ["proposal.md", "spec-delta.md", "tasks.md"] as const;

export type PlanFindings = {
  /** Plan files absent from the folder. When any is missing, the other findings are null. */
  missing: string[];
  needsYourCall: {
    found: boolean;
    /** The heading is there with nothing under it. */
    empty: boolean;
    items: CallItem[];
    /** Lines that are neither an item nor its continuation (the lone line excluded). */
    unmarked: string[];
    /** With no item, the section's only line stands for « nothing to decide ». */
    nothingToDecide: string | null;
  } | null;
  domain: string | null;
  scenarios: { count: number; titles: string[]; incomplete: string[]; duplicates: string[] } | null;
  tasks: { count: number; withoutCommand: Task[]; malformed: Task[] } | null;
  paths: { cited: number; invented: string[]; notCreated: string[] } | null;
};

export type PlanOptions = {
  /** The tree the plan was written against: a path the plan does not create must exist there. */
  base: string;
};

const read = (path: string) => readFileSync(path, "utf8");

/**
 * Reads the three plan files of `folder`. A path a ticked task creates must exist in `sandbox`
 * (an archived plan's own `.sdd/changes/…` paths have moved with it, so they are not checked).
 */
export function planFindings(sandbox: string, folder: string, opts: PlanOptions): PlanFindings {
  const file = (name: string) => join(folder, name);
  const missing = PLAN_FILES.filter((n) => !existsSync(file(n)));
  if (missing.length) return { missing, needsYourCall: null, domain: null, scenarios: null, tasks: null, paths: null };

  const call = needsYourCall(read(file("proposal.md")));
  const lines = call.body.split(/\r?\n/).filter((l) => l.trim());
  const nothingToDecide = call.found && !call.items.length && lines.length === 1 ? lines[0].trim() : null;

  const delta = parseSpecDelta(read(file("spec-delta.md")));
  const titles = delta.scenarios.map((s) => s.title);

  const tasksText = read(file("tasks.md"));
  const tasks = parseTasks(tasksText);
  const cited = citedPaths(tasksText);

  return {
    missing: [],
    needsYourCall: {
      found: call.found,
      empty: call.found && !lines.length,
      items: call.items,
      unmarked: nothingToDecide ? [] : call.unmarked,
      nothingToDecide,
    },
    domain: delta.domain,
    scenarios: {
      count: delta.scenarios.length,
      titles,
      incomplete: delta.scenarios.filter((s) => !s.whens || !s.thens).map((s) => s.title),
      duplicates: [...new Set(titles.filter((t, i) => titles.indexOf(t) !== i))],
    },
    tasks: {
      count: tasks.length,
      withoutCommand: tasks.filter((t) => !t.command),
      malformed: tasks.filter((t) => !t.wellFormed),
    },
    paths: {
      cited: cited.length,
      invented: cited.filter((p) => !p.createdHere && !existsSync(join(opts.base, p.path))).map((p) => p.path),
      notCreated: cited
        .filter((p) => p.createdHere && tasks[p.task - 1]?.checked && !p.path.startsWith(".sdd/") && !existsSync(join(sandbox, p.path)))
        .map((p) => p.path),
    },
  };
}

/** The verdict of each plan check, from the findings. */
export const planOk = {
  needsYourCall: (f: PlanFindings) => Boolean(f.needsYourCall?.found && !f.needsYourCall.empty && !f.needsYourCall.unmarked.length),
  domain: (f: PlanFindings) => Boolean(f.domain),
  scenarios: (f: PlanFindings) => Boolean(f.scenarios && f.scenarios.count >= 2 && !f.scenarios.incomplete.length && !f.scenarios.duplicates.length),
  tasks: (f: PlanFindings) => Boolean(f.tasks && f.tasks.count >= 3 && !f.tasks.withoutCommand.length && !f.tasks.malformed.length),
  paths: (f: PlanFindings) => Boolean(f.paths && !f.paths.invented.length && !f.paths.notCreated.length),
};
