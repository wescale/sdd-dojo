// The participant's journey on disk (design D5): read and written only by the dojo tool.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Check } from "../gates/lib/types";

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** `dojo/.dojo/` by default. Tests point `DOJO_STATE_DIR` elsewhere. */
export const stateDir = () => process.env.DOJO_STATE_DIR ?? join(dojoDir, ".dojo");
export const progressFile = () => join(stateDir(), "progress.json");

/**
 * `setup`, the intro panels (`intro-*`, add-self-guided-intro D3), `big-picture`, `app-overview`
 * and `how-it-works` are step 0's screens (design D3).
 */
export type Screen = "brief" | "menu" | "gate-result" | "rescue-done" | "end" | "setup" | "intro-sdd" | "intro-skills" | "intro-skill-creator" | "big-picture" | "app-overview" | "how-it-works" | "freeze" | "replay";

export type StepRecord = {
  status: "open" | "passed";
  attempts: number;
  hints: number;
  rescued: boolean;
  /** Best stars while the step was current: 0–3, or 1 fixed after a rescue. */
  stars: number;
  bestStarsAt: string | null;
  /** The own rule the judge quoted for the best result. */
  touch: string | null;
  /** When the step became current (absent in journeys written before the band). */
  openedAt?: string;
  /**
   * The commit a `freeze` step was frozen at (`dojo: plan T1` at step 2, `dojo: implement T1` at
   * step 3), once the participant confirmed it. The name stays for existing journeys.
   */
  planCommit?: string;
  /** The reviews in the T1 `review.md` at the last PASS of a review step (🔁 Boucle vertueuse). */
  reviewPasses?: number;
  /** True when the T2 plan of the last PASS had an `[OPEN]` item on `release-notes` (🔍). */
  landmine?: boolean;
};

export type Judge = { quality: boolean; touch: string | null; good: string[]; missing: string[]; tip: string };

export type LastGate = {
  step: number;
  at: string;
  verdict: "PASS" | "FAIL";
  checks: Check[];
  judge: Judge | null;
  /** The FAIL tip from the agent. */
  tip: string | null;
  /** Why the agent's reply was not trusted, when it was not. */
  judgeDropped: string | null;
  /** This attempt's stars, and the step's best after it. */
  stars: number;
  best: number;
  newBelt: string | null;
  newAchievements: string[];
};

export type LastRescue = {
  step: number;
  at: string;
  /** Sandbox paths set aside under `.mine/step-N/`. */
  kept: string[];
  mineDir: string;
  newBelt: string | null;
  newAchievements: string[];
};

export type SetupError = { label: string; command: string | null; lines: string[] };

/** What the statusline and the SessionStart hook show, kept up to date on every write. */
export type Summary = { belt: string; title: string; position: string; stars: number; achievements: number; finished: boolean };

export type Progress = {
  version: 1;
  prefix: string;
  sandboxPath: string;
  /** Relative to `dojo/`: `.` for the real steps, `fixtures/demo` for the demo. */
  contentRoot: string;
  startedAt: string;
  current: { step: number; screen: Screen };
  steps: Record<string, StepRecord>;
  achievements: string[];
  lastGate: LastGate | null;
  lastRescue: LastRescue | null;
  /** The setup command that failed last, shown above gate 00's result until setup passes. */
  setupError?: SetupError | null;
  /** The last step's menu was left with « Étape suivante »: the end screen is shown from now on. */
  finished: boolean;
  summary: Summary;
};

export const newRecord = (): StepRecord => ({ status: "open", attempts: 0, hints: 0, rescued: false, stars: 0, bestStarsAt: null, touch: null });

export function loadProgress(): Progress | null {
  const file = progressFile();
  if (!existsSync(file)) return null;
  const data = JSON.parse(readFileSync(file, "utf8")) as Progress;
  if (data.version !== 1) throw new Error(`${file}: unsupported version ${String(data.version)}`);
  return data;
}

/** Writes a temp file next to `progress.json`, then renames it over: a crash leaves the old file whole. */
export function saveProgress(progress: Progress): void {
  const file = progressFile();
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    writeFileSync(tmp, `${JSON.stringify(progress, null, 2)}\n`);
    renameSync(tmp, file);
  } finally {
    rmSync(tmp, { force: true });
  }
}
