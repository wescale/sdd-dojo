// Every rule that decides a participant-visible outcome (design D4, D5): stars, best result,
// belts, hints, advance, rescue records and achievements. Pure functions over a progress object.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { needsYourCall } from "../gates/lib/parsers";
import { reviewPasses } from "../gates/lib/review";
import type { Check, GateResult } from "../gates/lib/types";
import { position, type Step } from "./content";
import { newRecord, type Judge, type LastGate, type LastRescue, type Progress, type Screen, type StepRecord, type Summary } from "./progress";

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export type Achievement = { id: string; icon: string; title: string; description: string; when: string };

export const loadAchievements = (): Achievement[] =>
  JSON.parse(readFileSync(join(dojoDir, "achievements.json"), "utf8")).achievements;

export const SETUP_BELT = "⚪";

export const BELT_NAMES: Record<string, string> = {
  "⚪": "BLANCHE",
  "🟡": "JAUNE",
  "🟠": "ORANGE",
  "🟢": "VERTE",
  "🔵": "BLEUE",
  "🟤": "MARRON",
  "⚫": "NOIRE",
};

export class DojoError extends Error {}

const record = (p: Progress, step: number): StepRecord => (p.steps[step] ??= newRecord());
const stepOf = (steps: Step[], n: number): Step => {
  const step = steps.find((s) => s.step === n);
  if (!step) throw new DojoError(`no step ${n} in the content`);
  return step;
};

/** The belt of the last step, in order, that is passed or rescued. */
export function beltOf(p: Progress, steps: Step[]): string {
  const passed = steps.filter((s) => p.steps[s.step]?.status === "passed");
  return passed.length ? passed[passed.length - 1].belt : SETUP_BELT;
}

export const totalStars = (p: Progress) => Object.values(p.steps).reduce((sum, r) => sum + r.stars, 0);

export function summarize(p: Progress, steps: Step[]): Summary {
  const step = stepOf(steps, p.current.step);
  return {
    belt: beltOf(p, steps),
    title: step.title,
    position: position(steps, step),
    stars: totalStars(p),
    achievements: p.achievements.length,
    finished: p.finished,
  };
}

/** A fresh journey on the first step of the content (on its brief, or `screen`). */
export function initProgress(opts: { prefix: string; sandboxPath: string; contentRoot: string; now: string; screen?: Screen }, steps: Step[]): Progress {
  if (!/^[a-z][a-z0-9]{0,7}$/.test(opts.prefix)) throw new DojoError(`prefix "${opts.prefix}": 1 to 8 lowercase letters or digits, starting with a letter`);
  if (!steps.length) throw new DojoError(`no step file under ${opts.contentRoot}/steps/`);
  const first = steps[0].step;
  const p: Progress = {
    version: 1,
    prefix: opts.prefix,
    sandboxPath: opts.sandboxPath,
    contentRoot: opts.contentRoot,
    startedAt: opts.now,
    current: { step: first, screen: opts.screen ?? "brief" },
    steps: { [first]: { ...newRecord(), openedAt: opts.now } },
    achievements: [],
    lastGate: null,
    lastRescue: null,
    finished: false,
    summary: undefined as unknown as Summary,
  };
  p.summary = summarize(p, steps);
  return p;
}

// -------------------------------------------------------------------------------------------
// Gate replies

export type GateReply =
  | { verdict: "FAIL"; checks: Check[]; tip: string }
  | { verdict: "PASS"; checks: Check[]; judge: Judge };

const isString = (x: unknown): x is string => typeof x === "string";
const isStrings = (x: unknown): x is string[] => Array.isArray(x) && x.every(isString);
const isCheck = (x: unknown): x is Check =>
  typeof x === "object" && x !== null && isString((x as Check).id) && typeof (x as Check).ok === "boolean" && isString((x as Check).msg);

/** Checks the shape of a `dojo-gate` reply (spec dojo-gates). Stars are never part of it. */
export function validateGateReply(reply: unknown): { ok: true; reply: GateReply } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (typeof reply !== "object" || reply === null || Array.isArray(reply)) return { ok: false, errors: ["not a JSON object"] };
  const r = reply as Record<string, unknown>;
  if (r.verdict !== "PASS" && r.verdict !== "FAIL") errors.push(`verdict is ${JSON.stringify(r.verdict)}, expected "PASS" or "FAIL"`);
  if (!Array.isArray(r.checks) || !r.checks.length || !r.checks.every(isCheck)) errors.push("checks must be a non-empty array of { id, ok, msg }");
  if ("stars" in r) errors.push("the reply states stars: the dojo computes them");
  if (r.verdict === "FAIL") {
    if (!isString(r.tip) || !r.tip.trim()) errors.push("a FAIL reply needs a tip");
    if ("judge" in r) errors.push("a FAIL reply has no judge part");
  }
  if (r.verdict === "PASS") {
    const j = r.judge as Record<string, unknown> | undefined;
    if (typeof j !== "object" || j === null) errors.push("a PASS reply needs a judge part");
    else {
      if (typeof j.quality !== "boolean") errors.push("judge.quality must be a boolean");
      if (j.touch !== null && (!isString(j.touch) || !j.touch.trim())) errors.push("judge.touch must be a quote or null");
      if (!isStrings(j.good)) errors.push("judge.good must be a list of strings");
      if (!isStrings(j.missing)) errors.push("judge.missing must be a list of strings");
      if (!isString(j.tip)) errors.push("judge.tip must be a string");
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, reply: reply as GateReply };
}

/** FAIL = 0, PASS = 1, + quality = 2, + a touch with quality = 3. */
export function starsFor(verdict: "PASS" | "FAIL", judge: Judge | null): number {
  if (verdict === "FAIL") return 0;
  if (!judge?.quality) return 1;
  return judge.touch ? 3 : 2;
}

// -------------------------------------------------------------------------------------------
// Achievements

export type GameEvent = { kind: "gate" | "rescue"; step: number; stars: number; previousBest: number };

type Predicate = (p: Progress, steps: Step[], e: GameEvent, arg?: string) => boolean;

/** « Every step » means every checked step: a bonus step is never passed and never counts. */
const checked = (steps: Step[]) => steps.filter((s) => !s.bonus);
const allPassed = (p: Progress, steps: Step[]) => checked(steps).every((s) => p.steps[s.step]?.status === "passed");

export const PREDICATES: Record<string, Predicate> = {
  "first-pass": (_p, _s, e) => e.kind === "gate" && e.stars >= 1,
  "upgrade-to-3": (_p, _s, e) => e.kind === "gate" && e.previousBest === 2 && e.stars === 3,
  "no-help-all": (p, steps) => allPassed(p, steps) && checked(steps).every((s) => !p.steps[s.step].rescued && p.steps[s.step].hints === 0),
  "all-passed": allPassed,
  "step-passed": (p, _s, e, arg) => Number(arg) === e.step && p.steps[e.step]?.status === "passed",
  "review-passes": (p, _s, e, arg) => e.kind === "gate" && e.stars >= 1 && (p.steps[e.step]?.reviewPasses ?? 0) >= Number(arg),
  landmine: (p, _s, e) => e.kind === "gate" && e.stars >= 1 && p.steps[e.step]?.landmine === true,
};

/** Awards the achievements earned by `event` (each at most once) and returns the new ids. */
export function award(p: Progress, steps: Step[], event: GameEvent, defs: Achievement[]): string[] {
  const won: string[] = [];
  for (const def of defs) {
    if (p.achievements.includes(def.id)) continue;
    const [name, arg] = def.when.split(":");
    const predicate = PREDICATES[name];
    if (!predicate) throw new DojoError(`achievement ${def.id}: unknown condition "${def.when}"`);
    if (predicate(p, steps, event, arg)) won.push(def.id);
  }
  p.achievements.push(...won);
  return won;
}

// -------------------------------------------------------------------------------------------
// Actions

/** What the dojo answers to a gate or a rescue on a bonus step (add-bonus-retro D2). */
export const BONUS_UNCHECKED = "le bonus n'est pas vérifié : essaie l'idée, puis 🏁 Terminer le parcours";

/** Gating is offered on the current step only, until it is rescued, and never on a bonus step. */
export function gateProblem(p: Progress, step: number, steps: Step[]): string | null {
  if (p.finished) return "le parcours est terminé";
  if (steps.find((s) => s.step === step)?.bonus) return BONUS_UNCHECKED;
  if (step === 0) return "l'installation se vérifie avec setup-check, sans juge ni sauvetage";
  if (step !== p.current.step) return `l'étape ${step} n'est plus l'étape en cours : son résultat est figé`;
  if (p.steps[step]?.rescued) return "cette étape a été sauvée (🛟) : son étoile est fixe";
  return null;
}

/**
 * What the tool reads in the sandbox for a gate, outside the model: the reviews of a review step,
 * and whether the T2 plan asks the ticket author about the landmine (🔍).
 */
export type GateFacts = { reviewPasses?: number; landmine?: boolean };

/** The landmine of T2 (add-step-5-unknowns D5): `scripts/release-notes.ts` reads `currentVersion`. */
const LANDMINE = /release-notes/i;

/**
 * The facts of a gate on `sandbox`: for a review step, the reviews in its ticket's `review.md`;
 * for the T2 plan step, whether an `[OPEN]` item of its `proposal.md` names `release-notes`.
 */
export function gateFacts(steps: Step[], step: number, sandbox: string): GateFacts {
  const s = steps.find((x) => x.step === step);
  if (!s?.ticket || (s.skill !== "review" && !(s.skill === "plan" && s.ticket === "T2"))) return {};
  const changes = join(sandbox, ".sdd/changes");
  const id = s.ticket.toLowerCase();
  const found = existsSync(changes) ? readdirSync(changes).filter((n) => n.startsWith(`${id}-`)) : [];
  if (found.length !== 1) return {};
  const folder = join(changes, found[0]);
  if (s.skill === "review") return { reviewPasses: reviewPasses(folder) };
  const proposal = join(folder, "proposal.md");
  const items = existsSync(proposal) ? needsYourCall(readFileSync(proposal, "utf8")).items : [];
  return { landmine: items.some((i) => i.status === "OPEN" && LANDMINE.test(`${i.text} ${i.detail ?? ""}`)) };
}

/**
 * Records a gate. The fresh runner result always wins: a malformed reply or a verdict that
 * differs from it drops the judge part, and the step gets the runner's verdict alone.
 */
export function recordGate(p: Progress, steps: Step[], reply: unknown, runner: GateResult, now: string, defs: Achievement[], facts: GateFacts = {}): LastGate {
  const problem = gateProblem(p, runner.step, steps);
  if (problem) throw new DojoError(problem);
  const valid = validateGateReply(reply);
  let judgeDropped: string | null = null;
  if (!valid.ok) judgeDropped = `réponse du juge invalide (${valid.errors.join("; ")})`;
  else if (valid.reply.verdict !== runner.verdict) judgeDropped = `le juge annonçait ${valid.reply.verdict}, le script dit ${runner.verdict}`;
  const trusted = valid.ok && !judgeDropped ? valid.reply : null;
  const judge = trusted?.verdict === "PASS" ? trusted.judge : null;
  const stars = starsFor(runner.verdict, judge);

  const beltBefore = beltOf(p, steps);
  const r = record(p, runner.step);
  const previousBest = r.stars;
  r.attempts += 1;
  if (runner.verdict === "PASS") r.status = "passed";
  if (runner.verdict === "PASS" && facts.reviewPasses !== undefined) r.reviewPasses = facts.reviewPasses;
  if (runner.verdict === "PASS" && facts.landmine !== undefined) r.landmine = facts.landmine;
  if (stars > r.stars) {
    r.stars = stars;
    r.bestStarsAt = now;
    r.touch = stars === 3 ? judge!.touch : null;
  }
  const beltAfter = beltOf(p, steps);
  const newAchievements = award(p, steps, { kind: "gate", step: runner.step, stars, previousBest }, defs);
  p.lastGate = {
    step: runner.step,
    at: now,
    verdict: runner.verdict,
    checks: runner.checks,
    judge,
    tip: trusted?.verdict === "FAIL" ? trusted.tip : null,
    judgeDropped,
    stars,
    best: r.stars,
    newBelt: beltAfter !== beltBefore ? beltAfter : null,
    newAchievements,
  };
  p.current.screen = "gate-result";
  p.summary = summarize(p, steps);
  return p.lastGate;
}

/**
 * Records gate 00 (design D3): no agent reply and no judge, so no stars, and no game event, so
 * setup never counts as the journey's first passed gate. A PASS makes step 0 passed (⚪).
 */
export function recordSetup(p: Progress, steps: Step[], runner: GateResult, now: string): LastGate {
  if (p.current.step !== 0) throw new DojoError("l'installation est déjà terminée");
  const r = record(p, 0);
  r.attempts += 1;
  if (runner.verdict === "PASS") r.status = "passed";
  p.lastGate = {
    step: 0,
    at: now,
    verdict: runner.verdict,
    checks: runner.checks,
    judge: null,
    tip: null,
    judgeDropped: null,
    stars: 0,
    best: 0,
    newBelt: null,
    newAchievements: [],
  };
  p.current.screen = "setup";
  p.summary = summarize(p, steps);
  return p.lastGate;
}

/** Serves the next hint (1, 2, 3, then 3 again). Hints never change stars. */
export function serveHint(p: Progress, steps: Step[]): { level: number; text: string } {
  const step = stepOf(steps, p.current.step);
  const r = record(p, step.step);
  r.hints += 1;
  const level = Math.min(r.hints, 3);
  p.current.screen = "menu";
  p.summary = summarize(p, steps);
  return { level, text: step.hints[level - 1] };
}

/**
 * Leaves the current step, once passed (a bonus step needs no pass: 🏁 leaves it). The next step
 * becomes current; after the last, the end.
 */
export function advance(p: Progress, steps: Step[], now?: string): void {
  if (p.finished) return;
  const bonus = stepOf(steps, p.current.step).bonus;
  if (!bonus && record(p, p.current.step).status !== "passed") throw new DojoError(`l'étape ${p.current.step} n'est pas encore validée`);
  const next = steps.find((s) => s.step > p.current.step);
  if (next) {
    p.current = { step: next.step, screen: "brief" };
    const r = record(p, next.step);
    if (now) r.openedAt ??= now;
  } else {
    p.finished = true;
    p.current.screen = "end";
  }
  p.lastGate = null;
  p.lastRescue = null;
  p.summary = summarize(p, steps);
}

/** A rescued step: passed, 🛟, one fixed star, whatever it had before. */
export function recordRescue(
  p: Progress,
  steps: Step[],
  step: number,
  now: string,
  defs: Achievement[],
  kept: { mineDir: string; paths: string[] } = { mineDir: `.mine/step-${step}`, paths: [] },
): LastRescue {
  const problem = gateProblem(p, step, steps);
  if (problem) throw new DojoError(problem);
  const beltBefore = beltOf(p, steps);
  const r = record(p, step);
  const previousBest = r.stars;
  Object.assign(r, { status: "passed", rescued: true, stars: 1, bestStarsAt: now, touch: null });
  const beltAfter = beltOf(p, steps);
  const newAchievements = award(p, steps, { kind: "rescue", step, stars: 1, previousBest }, defs);
  p.current.screen = "rescue-done";
  p.lastGate = null;
  p.lastRescue = { step, at: now, kept: kept.paths, mineDir: kept.mineDir, newBelt: beltAfter !== beltBefore ? beltAfter : null, newAchievements };
  p.summary = summarize(p, steps);
  return p.lastRescue;
}
