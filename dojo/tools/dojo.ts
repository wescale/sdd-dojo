// The deterministic dojo tool (design D1). The /dojo conductor calls it for every screen and every
// state change, and prints `text` verbatim. Usage (from dojo/): npm run dojo -- <command> [args]
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runGate } from "../gates/run";
import { loadSteps, runtimeFromEnv, type Step } from "./content";
import { loadProgress, saveProgress, stateDir, type Progress } from "./progress";
import { applyRescue, planRescue, readNote, solutionsDir } from "./rescue";
import { advance, DojoError, gateFacts, gateProblem, initProgress, loadAchievements, recordGate, recordRescue, recordSetup, serveHint, validateGateReply } from "./scoring";
import { gate as setupGate } from "../gates/00";
import type { GateResult } from "../gates/lib/types";
import { applySetup, gitUserName, PLACEHOLDER, planSetup, prefixProblem, suggestPrefix } from "./setup";
import {
  appOverviewScreen,
  bigPictureScreen,
  briefScreen,
  currentScreen,
  endScreen,
  baseWords,
  freezePlanOf,
  freezeScreen,
  gateResultScreen,
  hintScreen,
  howItWorksScreen,
  introSddScreen,
  introSkillCreatorScreen,
  introSkillsScreen,
  improveScreen,
  menuScreen,
  plainNote,
  prefixScreen,
  progressScreen,
  rescueDoneScreen,
  replayPlanOf,
  replayScreen,
  rescuePlanScreen,
  setupPlanScreen,
  setupResultScreen,
  stepMenu,
  welcomeScreen,
  type ScreenOutput,
} from "./screens";
import { writeGallery } from "./gallery";
import { applyFreeze, applyReplay } from "./checkpoint";
import { noteOnPanel, panelFile, writePanel, type Panel } from "./panel";
import { extractSessions } from "./sessions";

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const now = () => new Date().toISOString();

/** The sandbox of a journey: `sandboxPath` is relative to `dojo/`. */
export const sandboxOf = (p: Progress) => resolve(dojoDir, p.sandboxPath);

const DEFAULT_SANDBOX = "../sandbox";

/** A wrong command line: exit code 2, and no note on the band. */
class UsageError extends Error {
  readonly exitCode = 2;
}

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

/** Setup commands run before the journey exists, and while it is still on step 0. */
function setupJourney(): Progress | null {
  const p = loadProgress();
  if (p && (p.current.step !== 0 || p.finished)) throw new DojoError("l'installation est terminée : tape /dojo pour reprendre ton étape");
  return p;
}

/** The prefix of a setup command: `--prefix`, else the journey's. Refused with the rule when invalid. */
function setupPrefix(rest: string[], p: Progress | null): string {
  const prefix = arg(rest, "--prefix") ?? p?.prefix;
  if (!prefix) throw new DojoError("il faut un préfixe (--prefix <p>)");
  const problem = prefixProblem(prefix);
  if (problem) throw new DojoError(`préfixe refusé, ${problem}`);
  return prefix;
}

const setupSandbox = (rest: string[], p: Progress | null) => arg(rest, "--sandbox") ?? p?.sandboxPath ?? DEFAULT_SANDBOX;

/** Gate 00 on the journey's sandbox, recorded as step 0. */
function checkSetup(p: Progress, steps: Step[]): ScreenOutput {
  const checks = setupGate({ sandbox: sandboxOf(p), prefix: p.prefix });
  const runner: GateResult = { step: 0, verdict: checks.every((c) => c.ok) ? "PASS" : "FAIL", checks };
  recordSetup(p, steps, runner, now());
  if (runner.verdict === "PASS") p.setupError = null;
  return commit(p, setupResultScreen(p, steps));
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
      const p = initProgress({ prefix, sandboxPath: arg(rest, "--sandbox") ?? DEFAULT_SANDBOX, contentRoot, now: now() }, steps);
      return commit(p, briefScreen(p, steps));
    }
    case "panel": {
      // What the band shows at session start and after /dojo: the current screen, as left.
      const out = await run(["state", ...rest]);
      return { ...(out as ScreenOutput), text: `panel : ${relative(dojoDir, panelFile())}`, menu: null };
    }
    case "state": {
      const p = loadProgress();
      if (!p) return welcomeScreen(loadSteps(arg(rest, "--content") ?? "."));
      const steps = loadSteps(p.contentRoot);
      const out = currentScreen(p, steps, defs, note(p));
      // A journey that has not moved since init is a first visit, not a return.
      const untouched = p.current.step === steps[0]?.step && p.current.screen === "brief" && Object.values(p.steps).every((r) => !r.attempts && !r.hints && !r.rescued);
      const back = `👋 Bon retour, ${p.prefix} ! On reprend où tu en étais.`;
      return untouched ? out : { ...out, text: ` ${back}\n\n${out.text}`, panel: { ...out.panel, note: back } };
    }
    case "screen": {
      const name = rest[0];
      if (name === "setup-prefix") {
        setupJourney();
        return prefixScreen(loadSteps(arg(rest, "--content") ?? "."), suggestPrefix(gitUserName()));
      }
      // Before any journey, « Retour » leads back to the welcome screen.
      if (!loadProgress() && (name === "current" || name === "menu")) return welcomeScreen(loadSteps(arg(rest, "--content") ?? "."));
      const { p, steps } = journey();
      const afterSetup = {
        "intro-sdd": introSddScreen,
        "intro-skills": introSkillsScreen,
        "intro-skill-creator": introSkillCreatorScreen,
        "big-picture": bigPictureScreen,
        "app-overview": appOverviewScreen,
        "how-it-works": howItWorksScreen,
      } as const;
      if (Object.hasOwn(afterSetup, name)) {
        if (p.current.step !== 0 || p.steps[0]?.status !== "passed") throw new DojoError("cet écran suit une installation réussie");
        const screen = name as keyof typeof afterSetup;
        p.current.screen = screen;
        return commit(p, afterSetup[screen](steps, p));
      }
      if (p.current.step === 0 && (name === "brief" || name === "improve")) return currentScreen(p, steps, defs, note(p));
      if (name === "brief") {
        if (!p.finished) p.current.screen = "brief";
        return commit(p, p.finished ? endScreen(p, steps, defs) : briefScreen(p, steps));
      }
      if (name === "menu") return menuOf(p, steps);
      if (name === "improve") {
        // The screen it was opened from stays current: ↩️ Retour and a resume go back to it.
        return commit(p, improveScreen(p, steps));
      }
      if (name === "progress") return progressScreen(p, steps, defs);
      if (name === "current") return currentScreen(p, steps, defs, note(p));
      throw new DojoError(`unknown screen "${name}" (brief, menu, improve, progress, current, setup-prefix, intro-sdd, intro-skills, intro-skill-creator, big-picture, app-overview, how-it-works)`);
    }
    case "progress": {
      const { p, steps } = journey();
      return progressScreen(p, steps, defs);
    }
    case "setup-plan": {
      const p = setupJourney();
      const prefix = setupPrefix(rest, p);
      const steps = loadSteps(p?.contentRoot ?? arg(rest, "--content") ?? ".");
      const sandboxPath = setupSandbox(rest, p);
      return setupPlanScreen(steps, planSetup({ prefix, sandbox: resolve(dojoDir, sandboxPath), shown: sandboxPath }));
    }
    case "setup-apply": {
      const existing = setupJourney();
      const prefix = setupPrefix(rest, existing);
      const contentRoot = existing?.contentRoot ?? arg(rest, "--content") ?? ".";
      const steps = loadSteps(contentRoot);
      const sandboxPath = setupSandbox(rest, existing);
      // The journey is written first, so an interrupted setup resumes on its screen.
      const p = existing ?? initProgress({ prefix, sandboxPath, contentRoot, now: now(), screen: "setup" }, steps);
      Object.assign(p, { prefix, sandboxPath });
      p.current.screen = "setup";
      saveProgress(p);
      const result = applySetup(planSetup({ prefix, sandbox: sandboxOf(p), shown: sandboxPath }));
      p.setupError = result.ok ? null : { label: result.label, command: result.command, lines: result.lines };
      return checkSetup(p, steps);
    }
    case "setup-check": {
      const p = setupJourney();
      if (!p) throw new DojoError("aucune installation à vérifier : choisis d'abord ton préfixe");
      return checkSetup(p, loadSteps(p.contentRoot));
    }
    case "hint": {
      const { p, steps } = journey();
      if (p.finished) throw new DojoError("le parcours est terminé");
      if (p.current.step === 0) throw new DojoError("pas d'indice pendant l'installation");
      const { level, text } = serveHint(p, steps);
      return commit(p, hintScreen(p, steps, level, text));
    }
    case "context": {
      // What the conductor hands to dojo-gate (and, with the question, to dojo-tutor).
      const { p, steps } = journey();
      // `/dojo gate` asks first with --gate: a bonus step stops there, before any agent runs.
      if (rest.includes("--gate")) {
        const problem = gateProblem(p, p.current.step, steps);
        if (problem) throw new DojoError(problem);
      }
      // The judge's session window (add-session-evidence D6): the skill of the step, since the journey began.
      const skill = steps.find((s) => s.step === p.current.step)?.skill;
      return {
        step: p.current.step,
        prefix: p.prefix,
        sandboxPath: sandboxOf(p),
        contentRoot: p.contentRoot,
        ...(skill ? { skill: `${p.prefix}-${skill}` } : {}),
        since: p.startedAt,
        ...(p.lastGate ? { lastGate: { verdict: p.lastGate.verdict, checks: p.lastGate.checks } } : {}),
        ...(p.lastRescue ? { mineDir: p.lastRescue.mineDir, keptPaths: p.lastRescue.kept } : {}),
        // Docker mode only, for dojo-facilitator: terminals are shells in the container.
        ...(runtimeFromEnv() === "docker" ? { runtime: "docker" } : {}),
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
      const problem = gateProblem(p, p.current.step, steps);
      if (problem) throw new DojoError(problem);
      // The reply saved by dojo-gate, or one piped in with --stdin (tests).
      const raw = rest.includes("--stdin") ? readStdin() : existsSync(replyFile()) ? readFileSync(replyFile(), "utf8") : "";
      rmSync(replyFile(), { force: true });
      const reply = parseReply(raw);
      const runner = await runGate(p.current.step, sandboxOf(p), p.prefix, p.contentRoot);
      if ("error" in runner) {
        return { ...menuScreen(p, steps, ` ⚠ Le gate n'a pas pu tourner : ${runner.error}\n    Rien n'est enregistré. Vérifie ton sandbox, puis revalide.`) };
      }
      recordGate(p, steps, reply, runner, now(), defs, gateFacts(steps, p.current.step, sandboxOf(p)));
      return commit(p, gateResultScreen(p, steps, defs));
    }
    case "advance": {
      const { p, steps } = journey();
      advance(p, steps, now());
      if (p.finished) return commit(p, endScreen(p, steps, defs));
      // A `freeze` step starts by committing the plan, once the participant agrees.
      const step = steps.find((s) => s.step === p.current.step)!;
      if (step.freeze && !p.steps[step.step]?.planCommit) {
        p.current.screen = "freeze";
        return commit(p, currentScreen(p, steps, defs, note(p)));
      }
      return commit(p, briefScreen(p, steps));
    }
    case "freeze-apply": {
      const { p, steps } = journey();
      if (p.current.screen !== "freeze") throw new DojoError("rien à figer : le plan de cette étape est déjà commité");
      const sha = applyFreeze(freezePlanOf(p, steps));
      p.steps[p.current.step].planCommit = sha;
      p.current.screen = "brief";
      const out = briefScreen(p, steps);
      const what = baseWords(steps, p.current.step).committed;
      return commit(p, { ...out, panel: { ...out.panel, note: { text: `📌 ${what} (${sha.slice(0, 7)}) : à toi de jouer.`, tone: "ok" } } });
    }
    case "replay-plan": {
      const { p, steps } = journey();
      const r = p.steps[p.current.step];
      if (!r?.planCommit || r.rescued || p.finished) throw new DojoError("rien à rejouer dans cette étape");
      const out = replayScreen(p, steps, replayPlanOf(p, steps));
      p.current.screen = "replay";
      return commit(p, out);
    }
    case "replay-apply": {
      const { p, steps } = journey();
      const r = p.steps[p.current.step];
      if (p.current.screen !== "replay" || !r?.planCommit) throw new DojoError("ouvre d'abord 🔄 Rejouer pour voir ce qui change");
      const plan = replayPlanOf(p, steps);
      applyReplay(plan);
      p.current.screen = "brief";
      const skill = steps.find((s) => s.step === p.current.step)?.skill;
      const out = briefScreen(p, steps);
      const rerun = skill ? ` : session neuve, puis /${p.prefix}-${skill} ${plan.ticket}` : "";
      const back = baseWords(steps, p.current.step).back;
      return commit(p, { ...out, panel: { ...out.panel, note: { text: `🔄 ${plan.ticket} est revenu ${back}${rerun}`, tone: "ok" } } });
    }
    case "rescue-plan": {
      const { p, steps } = journey();
      const step = rest[0] ? Number(rest[0]) : p.current.step;
      const problem = gateProblem(p, step, steps);
      if (problem) throw new DojoError(problem);
      const plan = planRescue({ step, prefix: p.prefix, sandbox: sandboxOf(p), contentRoot: p.contentRoot });
      return rescuePlanScreen(p, steps, plan, relative(dojoDir, solutionsDir(p.contentRoot)));
    }
    case "rescue-apply": {
      const { p, steps } = journey();
      const step = rest[0] ? Number(rest[0]) : p.current.step;
      const problem = gateProblem(p, step, steps);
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
    case "reset": {
      // Start the dojo from the beginning: the journey's sandbox and dojo/.dojo/ are emptied (the
      // folders stay, so a mount point keeps working), the band shows the welcome.
      const plan = resetPlan();
      if (!rest.includes("--yes")) {
        return { screen: "reset", text: ["Pour repartir de zéro, je viderais :", ...plan.remove.map((r) => `  ${r}`), ...plan.refused.map((r) => `  (pas touché : ${r})`), "", "Relance avec --yes pour le faire, puis relance claude dans dojo/."].join("\n"), menu: null };
      }
      for (const { dir, keep } of plan.paths) emptyFolder(dir, keep);
      const welcome = welcomeScreen(loadSteps("."));
      return { ...welcome, text: [`Vidé :`, ...plan.remove.map((r) => `  ${r}`), ...plan.refused.map((r) => `  (pas touché : ${r})`), "", "Le dojo repart de l'accueil : relance claude dans dojo/."].join("\n"), menu: null };
    }
    case "sessions": {
      // The judge's session extract (add-session-evidence D5): no journey needed, never fails.
      const sandbox = arg(rest, "--sandbox");
      const skill = arg(rest, "--skill");
      if (!sandbox || !skill) throw new UsageError("usage: sessions --sandbox <path> --skill <p>-<skill> [--since <iso>]");
      return { screen: "sessions", text: extractSessions({ sandbox, skill, since: arg(rest, "--since") }).text, menu: null };
    }
    case "screens": {
      const contentRoot = arg(rest, "--content") ?? "fixtures/demo";
      const step = arg(rest, "--step");
      if (step !== undefined && !/^\d+$/.test(step)) throw new DojoError("--step needs a step number");
      const file = writeGallery(contentRoot, step === undefined ? undefined : Number(step));
      return { written: relative(dojoDir, file) };
    }
    default:
      throw new DojoError(`unknown command "${command ?? ""}". Commands: init, state, panel, reset, screen, setup-plan, setup-apply, setup-check, progress, hint, context, save-gate-reply, validate-gate, record-gate, advance, freeze-apply, replay-plan, replay-apply, rescue-plan, rescue-apply, rescue-note, sessions, screens`);
  }
}

/**
 * Removes every entry of `dir` but the folder itself; each name in `keep` stays, and is written
 * empty if it is missing (the sandbox's placeholder is tracked by the repo).
 */
function emptyFolder(dir: string, keep: string[]): void {
  for (const name of readdirSync(dir)) if (!keep.includes(name)) rmSync(join(dir, name), { recursive: true, force: true });
  for (const name of keep) if (!existsSync(join(dir, name))) writeFileSync(join(dir, name), "");
}

/** What `reset` empties: the journey's sandbox when it looks like one (outside dojo/, the template's backlog in it), and dojo/.dojo/. */
function resetPlan(): { paths: { dir: string; keep: string[] }[]; remove: string[]; refused: string[] } {
  let sandboxPath = DEFAULT_SANDBOX;
  try {
    sandboxPath = loadProgress()?.sandboxPath ?? DEFAULT_SANDBOX;
  } catch {
    // An unreadable progress file goes with .dojo/; the default sandbox is used.
  }
  const sandbox = resolve(dojoDir, sandboxPath);
  const paths: { dir: string; keep: string[] }[] = [];
  const remove: string[] = [];
  const refused: string[] = [];
  const inside = (a: string, b: string) => !relative(b, a).startsWith("..") && relative(b, a) !== "";
  const hasEntries = (dir: string, keep: string[] = []) => existsSync(dir) && readdirSync(dir).some((name) => !keep.includes(name));
  if (hasEntries(sandbox, [PLACEHOLDER])) {
    const looksLikeSandbox = existsSync(join(sandbox, "backlog/T1.md")) && !inside(dojoDir, sandbox) && sandbox !== dojoDir && !inside(sandbox, dojoDir);
    if (looksLikeSandbox) {
      paths.push({ dir: sandbox, keep: [PLACEHOLDER] });
      remove.push(`${relative(process.cwd(), sandbox) || sandbox}/  (ton sandbox, ses skills, son git ; ${PLACEHOLDER} reste)`);
    } else refused.push(`${sandbox} : ne ressemble pas à un sandbox du dojo`);
  }
  if (hasEntries(stateDir())) {
    paths.push({ dir: stateDir(), keep: [] });
    remove.push(`${relative(process.cwd(), stateDir()) || stateDir()}/  (progression, bandeau, prompts)`);
  }
  if (!remove.length) remove.push("rien : le dojo est déjà à zéro");
  return { paths, remove, refused };
}

/** The menu of the current screen, without repeating its text: what the conductor shows after a question. */
function menuOf(p: Progress, steps: Step[]): ScreenOutput {
  const out = currentScreen(p, steps, loadAchievements(), note(p));
  return { screen: out.screen, text: "", menu: out.menu ?? stepMenu(p, steps), panel: out.panel };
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

/** Runs a command; a screen also becomes the band's panel, a refusal a note on the panel shown. */
export async function main(argv: string[]): Promise<string> {
  const json = argv.includes("--json");
  try {
    const out = await run(argv.filter((a) => a !== "--json"));
    if ("panel" in out && out.panel) writePanel(out.panel as Panel);
    return format(out, json);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (err instanceof DojoError) noteOnPanel(message);
    throw Object.assign(new Error(message), { output: JSON.stringify({ error: message }), exitCode: err instanceof UsageError ? 2 : 1 });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    console.log(await main(process.argv.slice(2)));
  } catch (err) {
    console.log((err as { output?: string }).output ?? JSON.stringify({ error: String(err) }));
    process.exit((err as { exitCode?: number }).exitCode ?? 1);
  }
}
