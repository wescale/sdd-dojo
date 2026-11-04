// The review record (sdd-artifacts, design §8.2) as data: gate 03 and the reference checker
// (`solutions/tools/check-states.ts`) format these findings in their own words, so both share one
// definition of a valid `review.md`.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { citesFile, hasPassHeadings, parseReview, scenarioVerdict } from "./parsers";

export type PassReport = {
  n: number;
  /** Labelled findings of the pass. */
  findings: number;
  /** Scenario titles without an `OK`/`KO` verdict. */
  noVerdict: string[];
  /** The start of each finding that cites no existing file. */
  noFile: string[];
  /** A `[CRIT]` finding while every verdict says `OK`. */
  critAllOk: boolean;
  /** Bullets that look like findings without a `[CRIT]`/`[IMPT]` label. */
  unlabelled: string[];
  /** `No findings.` next to findings. */
  contradicts: boolean;
  /** Neither findings nor `No findings.`. */
  silent: boolean;
  ok: boolean;
};

export type LoopEnd = { ok: boolean; clean: boolean; last: number; findings: number; ko: number; passes: number };

export type ReviewReport = {
  /** The file has `## Pass <n>` headings; otherwise it is one review. */
  headings: boolean;
  /** The pass numbers, in file order. */
  numbers: number[];
  /** Numbered 1, 2, 3… in order. */
  numbered: boolean;
  /** More passes than `maxPasses`. */
  tooMany: boolean;
  /** At least one review, numbered from 1, within `maxPasses`. */
  passesOk: boolean;
  passes: PassReport[];
  /** How the loop ended, when `loopEnd` is on and there is a review. */
  loopEnd: LoopEnd | null;
};

export type ReviewOptions = {
  /** Whether a path a finding cites exists. */
  exists: (path: string) => boolean;
  /** The most passes allowed; unset means no upper bound. */
  maxPasses?: number;
  /** Check how the loop ended: on a clean pass, or after `maxPasses` when not archived. */
  loopEnd?: boolean;
  archived?: boolean;
};

/** The review record checks on the text of `review.md`, against the `spec-delta.md` scenario titles. */
export function reviewFindings(text: string, titles: string[], opts: ReviewOptions): ReviewReport {
  const passes = parseReview(text);
  const numbers = passes.map((p) => p.n);
  const numbered = passes.every((p, i) => p.n === i + 1);
  const tooMany = opts.maxPasses !== undefined && passes.length > opts.maxPasses;
  const reports = passes.map((pass, i): PassReport => {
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
    return {
      n: pass.n,
      findings: pass.findings.length,
      noVerdict,
      noFile,
      critAllOk,
      unlabelled: pass.unlabelled,
      contradicts,
      silent,
      ok: !noVerdict.length && !noFile.length && !pass.unlabelled.length && !contradicts && !silent && !critAllOk,
    };
  });

  // The loop stops on a clean pass, or after the last allowed pass: anything else is a loop that
  // quit early. A change with findings left after that waits for the author, so it is never archived.
  let loopEnd: LoopEnd | null = null;
  const last = passes[passes.length - 1];
  if (opts.loopEnd && last) {
    const ko = titles.filter((t) => scenarioVerdict(last.body, t) === "KO").length;
    const clean = !ko && last.findings.length === 0;
    const atBound = opts.maxPasses !== undefined && passes.length === opts.maxPasses;
    loopEnd = { ok: clean || (atBound && !opts.archived), clean, last: last.n, findings: last.findings.length, ko, passes: passes.length };
  }

  return {
    headings: hasPassHeadings(text),
    numbers,
    numbered,
    tooMany,
    passesOk: passes.length >= 1 && numbered && !tooMany,
    passes: reports,
    loopEnd,
  };
}

/** The number of reviews in the `review.md` of a change folder: its `## Pass` blocks, 1 without headings, 0 without the file. */
export function reviewPasses(folder: string): number {
  const file = join(folder, "review.md");
  return existsSync(file) ? parseReview(readFileSync(file, "utf8")).length : 0;
}
