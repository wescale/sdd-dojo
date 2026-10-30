// The deterministic dojo tool (design D1). The /dojo conductor calls it for every screen and every
// state change, and prints `text` verbatim. Usage (from dojo/): npm run dojo -- <command> [args]
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runGate } from "../gates/run";
import { loadSteps, type Step } from "./content";
import { loadProgress, saveProgress, stateDir, type Progress } from "./progress";
import { applyRescue, planRescue, readNote, solutionsDir } from "./rescue";
import { advance, DojoError, gateProblem, initProgress, loadAchievements, recordGate, recordRescue, serveHint, validateGateReply } from "./scoring";
import {
  briefScreen,
  currentScreen,
  endScreen,
  gateResultScreen,
  hintScreen,
  improveScreen,
  menuScreen,
  plainNote,
  progressScreen,
  rescueDoneScreen,
  rescuePlanScreen,
  stepMenu,
  type ScreenOutput,
} from "./screens";
import { writeGallery } from "./gallery";

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const now = () => new Date().toISOString();

/** The sandbox of a journey: `sandboxPath` is relative to `dojo/`. */
export const sandboxOf = (p: Progress) => resolve(dojoDir, p.sandboxPath);

const NO_PROGRESS = [
  " Aucune partie en cours.",
  " L'installation (étape 0) arrive avec l'étape 1 du dojo.",
  " En attendant, pour jouer l'étape de démo :",
  "   npm run dojo -- init --content fixtures/demo --prefix <tes initiales>",
].join("\n");

type Output = ScreenOutput | Record<string, unknown>;

function journey(): { p: Progress; steps: Step[] } {
  const p = loadProgress();
  if (!p) throw new DojoError("no progress file: run init first");
  return { p, steps: loadSteps(p.contentRoot) };
}

/** Saves, then returns the screen. */
function commit(p: Progress, out: ScreenOutput): ScreenOutput {
  saveProgress(p);
  return out;
}

const replyFile = () => join(stateDir(), "gate-reply.json");

const note = (p: Progress) => (step: number) => readNote(p.contentRoot, step);

function readStdin(): string {
  try {
    return readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

export function parseReply(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    // A reply wrapped in prose or a code fence: take the outermost object.
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    try {
      return start >= 0 && end > start ? JSON.parse(raw.slice(start, end + 1)) : raw;
    } catch {
      return raw;
    }
  }
}

function arg(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

export async function run(argv: string[]): Promise<Output> {
  const [command, ...rest] = argv;
  const defs = loadAchievements();
  switch (command) {
    case "init": {
      const prefix = arg(rest, "--prefix");
      if (!prefix) throw new DojoError("init needs --prefix <p>");
      if (loadProgress() && !rest.includes("--force")) throw new DojoError(`a journey already exists (${join(stateDir(), "progress.json")}): add --force to start over`);
      const contentRoot = arg(rest, "--content") ?? ".";
      const steps = loadSteps(contentRoot);
      const p = initProgress({ prefix, sandboxPath: arg(rest, "--sandbox") ?? "../sandbox", contentRoot, now: now() }, steps);
      return commit(p, briefScreen(p, steps));
    }
    case "state": {
      const p = loadProgress();
      if (!p) return { screen: "none", noProgress: true, text: NO_PROGRESS, menu: null };
      const steps = loadSteps(p.contentRoot);
      const out = currentScreen(p, steps, defs, note(p));
      // A journey that has not moved since init is a first visit, not a return.
      const untouched = p.current.step === steps[0]?.step && p.current.screen === "brief" && Object.values(p.steps).every((r) => !r.attempts && !r.hints && !r.rescued);
      return untouched ? out : { ...out, text: ` 👋 Bon retour, ${p.prefix} ! On reprend où tu en étais.\n\n${out.text}` };
    }
    case "screen": {
      const { p, steps } = journey();
      const name = rest[0];
      if (name === "brief") {
        if (!p.finished) p.current.screen = "brief";
        return commit(p, p.finished ? endScreen(p, steps, defs) : briefScreen(p, steps));
      }
      if (name === "menu") return menuOf(p, steps);
      if (name === "improve") {
        p.current.screen = "menu";
        return commit(p, improveScreen(p, steps));
      }
      if (name === "progress") return progressScreen(p, steps, defs);
      if (name === "current") return currentScreen(p, steps, defs, note(p));
      throw new DojoError(`unknown screen "${name}" (brief, menu, improve, progress, current)`);
    }
    case "progress": {
      const { p, steps } = journey();
      return progressScreen(p, steps, defs);
    }
    case "hint": {
      const { p, steps } = journey();
      if (p.finished) throw new DojoError("le parcours est terminé");
      const { level, text } = serveHint(p, steps);
      return commit(p, hintScreen(p, steps, level, text));
    }
    case "context": {
      // What the conductor hands to dojo-gate (and, with the question, to dojo-tutor).
      const { p } = journey();
      return {
        step: p.current.step,
        prefix: p.prefix,
        sandboxPath: sandboxOf(p),
        contentRoot: p.contentRoot,
        ...(p.lastGate ? { lastGate: { verdict: p.lastGate.verdict, checks: p.lastGate.checks } } : {}),
        ...(p.lastRescue ? { mineDir: p.lastRescue.mineDir, keptPaths: p.lastRescue.kept } : {}),
      };
    }
    case "save-gate-reply": {
      // dojo-gate stores its reply here, so the conductor's record-gate call stays one short line.
      mkdirSync(stateDir(), { recursive: true });
      writeFileSync(replyFile(), readStdin());
      return { saved: true };
    }
    case "validate-gate": {
      const result = validateGateReply(parseReply(readStdin()));
      return result.ok ? { ok: true } : { ok: false, errors: result.errors };
    }
    case "record-gate": {
      const { p, steps } = journey();
      const problem = gateProblem(p, p.current.step);
      if (problem) throw new DojoError(problem);
      // The reply saved by dojo-gate, or one piped in with --stdin (tests, evals).
      const raw = rest.includes("--stdin") ? readStdin() : existsSync(replyFile()) ? readFileSync(replyFile(), "utf8") : "";
      rmSync(replyFile(), { force: true });
      const reply = parseReply(raw);
      const runner = await runGate(p.current.step, sandboxOf(p), p.prefix, p.contentRoot);
      if ("error" in runner) {
        return { ...menuScreen(p, steps, ` ⚠ Le gate n'a pas pu tourner : ${runner.error}\n    Rien n'est enregistré. Vérifie ton sandbox, puis revalide.`) };
      }
      recordGate(p, steps, reply, runner, now(), defs);
      return commit(p, gateResultScreen(p, steps, defs));
    }
    case "advance": {
      const { p, steps } = journey();
      advance(p, steps);
      return commit(p, p.finished ? endScreen(p, steps, defs) : briefScreen(p, steps));
    }
    case "rescue-plan": {
      const { p, steps } = journey();
      const step = rest[0] ? Number(rest[0]) : p.current.step;
      const problem = gateProblem(p, step);
      if (problem) throw new DojoError(problem);
      const plan = planRescue({ step, prefix: p.prefix, sandbox: sandboxOf(p), contentRoot: p.contentRoot });
      return rescuePlanScreen(p, steps, plan, relative(dojoDir, solutionsDir(p.contentRoot)));
    }
    case "rescue-apply": {
      const { p, steps } = journey();
      const step = rest[0] ? Number(rest[0]) : p.current.step;
      const problem = gateProblem(p, step);
      if (problem) throw new DojoError(problem);
      const plan = planRescue({ step, prefix: p.prefix, sandbox: sandboxOf(p), contentRoot: p.contentRoot });
      const kept = applyRescue(plan);
      recordRescue(p, steps, step, now(), defs, { mineDir: plan.mineDir, paths: kept });
      return commit(p, rescueDoneScreen(p, steps, defs, readNote(p.contentRoot, step)));
    }
    case "rescue-note": {
      const p = loadProgress();
      const contentRoot = arg(rest, "--content") ?? p?.contentRoot ?? ".";
      const step = Number(rest.find((a) => /^\d+$/.test(a)) ?? p?.current.step);
      const note = readNote(contentRoot, step);
      if (!note) throw new DojoError(`no reference note for step ${step}`);
      return { screen: "rescue-note", text: plainNote(p ? note.replaceAll("ref-", `${p.prefix}-`) : note).join("\n"), menu: null };
    }
    case "screens": {
      const contentRoot = arg(rest, "--content") ?? "fixtures/demo";
      const file = writeGallery(contentRoot);
      return { written: relative(dojoDir, file) };
    }
    default:
      throw new DojoError(`unknown command "${command ?? ""}". Commands: init, state, screen, progress, hint, context, save-gate-reply, validate-gate, record-gate, advance, rescue-plan, rescue-apply, rescue-note, screens`);
  }
}

/** The menu of the current screen, without repeating its text: what the conductor shows after a question. */
function menuOf(p: Progress, steps: Step[]): ScreenOutput {
  const out = currentScreen(p, steps, loadAchievements(), note(p));
  return { screen: out.screen, text: "", menu: out.menu ?? stepMenu(p) };
}

/** The last line of a screen in text form: the menu as one line of JSON. */
export const MENU_MARK = "§MENU ";

/**
 * A screen as plain text, its menu on a last `§MENU {…}` line; anything else as one line of JSON.
 * Claude Code re-indents JSON output in the terminal, while plain text stays short there.
 */
export function format(out: Output, json: boolean): string {
  const screen = out as ScreenOutput;
  if (json || typeof screen.text !== "string" || !("menu" in screen)) return JSON.stringify(out);
  return [screen.text, ...(screen.menu ? [`${MENU_MARK}${JSON.stringify(screen.menu)}`] : [])].filter(Boolean).join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const argv = process.argv.slice(2);
  try {
    console.log(format(await run(argv.filter((a) => a !== "--json")), argv.includes("--json")));
  } catch (err) {
    console.log(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
    process.exit(1);
  }
}
