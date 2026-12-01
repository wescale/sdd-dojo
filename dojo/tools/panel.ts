// The band's content (design D1, D5): every screen also yields a panel, which the dojo-band mod
// draws as is. The mod has no dojo logic: titles, tabs, buttons and the argv each button runs
// all come from here.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fill, position, type Step } from "./content";
import { stateDir, type Progress } from "./progress";
import { BELT_NAMES, beltOf, loadAchievements, totalStars, type Achievement } from "./scoring";
import type { Action, Menu, Option } from "./screens";

export type Tone = "ok" | "ko" | "warn" | "dim" | "accent";
export type Line = string | { text: string; tone: Tone };
export type Run = { tool: string[] } | { conductor: "gate" | "compare" } | { local: "copy" | "show-prompt" };
export type Button = { label: string; hotkey: string; run: Run };
export type Tab = "flow" | "brief" | "progress";
export type Panel = {
  /** In the frame. */
  title: string;
  tabs: Record<Tab, Line[]>;
  buttons: Button[];
  /** A field whose value is appended as the last argument of `tool`; `submit` labels the button that sends it, as Enter does. */
  input?: { placeholder: string; tool: string[]; submit?: string };
  /** For 📋 Copier le prompt and the 📋 Prompt view. */
  prompt?: { text: string; file: string };
  /** One line under the buttons, e.g. why a typed prefix was refused. */
  note?: Line;
  /** The fixed last line. */
  status: string;
};

/** Lines are at most this wide: an 80-column terminal less the engine's marks (5), the frame and its padding (4), and a spare column. */
export const WIDTH = 70;

/** Terminal columns: emoji and a few symbols take two. */
export const columns = (s: string) =>
  [...s].reduce((n, ch) => {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === 0xfe0f || cp === 0x200d) return n;
    return n + (cp >= 0x1f000 || "⚪⚫⭐⏱✅❓⚖✨⏳☕".includes(ch) ? 2 : 1);
  }, 0);

export const lineText = (l: Line) => (typeof l === "string" ? l : l.text);

/** Wraps one line at `width`, the next ones under its first word. */
export function wrap(line: string, width = WIDTH): string[] {
  if (columns(line) <= width) return [line];
  // A deep indent (a check's second line) shrinks to 4 before anything wraps.
  const indent = /^ */.exec(line)![0].length;
  if (indent > 4) return wrap(`    ${line.trimStart()}`, width);
  // The next lines go under the text after a marker (✗, ①, -, 💡, 1.), never after a word.
  const lead = /^\s*(?:[^\p{L}\s]+\s+)?/u.exec(line)?.[0] ?? "";
  const pad = " ".repeat(Math.min(columns(lead), 12));
  const out: string[] = [];
  let current = "";
  for (const word of line.split(/(?<=\s)(?=\S)/)) {
    if (current && columns(current + word.trimEnd()) > width) {
      out.push(current.trimEnd());
      // A long word (a command, a path) goes flush left rather than being cut.
      current = (columns(pad + word.trim()) > width ? "" : pad) + word.trimStart();
    } else current += word;
    // A single word longer than the width: cut it.
    while (columns(current) > width) {
      let cut = "";
      for (const ch of current) {
        if (columns(cut + ch) > width) break;
        cut += ch;
      }
      out.push(cut);
      current = pad + current.slice(cut.length);
    }
  }
  if (current.trim()) out.push(current.trimEnd());
  return out;
}

/**
 * Plain text lines as band lines, checks and warnings toned. Not wrapped: the band wraps them to
 * the terminal's width (a line wrapped here at 70 would break twice in a narrower terminal).
 */
export function lines(text: string | string[]): Line[] {
  const all = Array.isArray(text) ? text.flatMap((l) => l.split(/\r?\n/)) : text.split(/\r?\n/);
  return all.map((l): Line => {
    const t = l.trimStart();
    if (t.startsWith("✓")) return { text: l, tone: "ok" };
    if (t.startsWith("✗")) return { text: l, tone: "ko" };
    if (t.startsWith("⚠")) return { text: l, tone: "warn" };
    return l;
  });
}

// -------------------------------------------------------------------------------------------
// Buttons

/** The short label of a menu option on a button. */
const SHORT: Record<string, string> = {
  "✅ J'ai terminé, valide mon étape": "✅ Vérifier",
  "✅ J'ai amélioré mon skill, revalide": "✅ Revalider",
  "🔁 J'ai corrigé, revalide": "🔁 Revalider",
  "🤔 Je suis bloqué, un indice": "🤔 Indice",
  "🤔 Un indice": "🤔 Indice",
  "🛟 Sauve-moi (solution de référence, ⭐ fixe)": "🛟 Sauve-moi",
  "📋 Ma progression": "📋 Progression",
  "📋 Mon parcours détaillé": "📋 Progression",
  "🚀 Étape suivante": "➡️ Étape suivante",
  "⭐ Améliorer pour la 3ᵉ étoile": "⭐ Améliorer",
  "⭐ Améliorer pour la 2ᵉ étoile": "⭐ Améliorer",
  "🔍 Compare ma version et la référence": "🔍 Comparer",
  "📜 Revoir la consigne": "📜 Consigne",
};

/** One letter per action, so a panel's hotkeys never clash (tabs take 1–3, the prompt c and w). */
const HOTKEY: Record<string, string> = {
  "setup-prefix": "o",
  "setup-plan": "l",
  "setup-apply": "v",
  "setup-check": "v",
  "intro-sdd": "e",
  "intro-skills": "e",
  "intro-skill-creator": "e",
  "skip-intro": "n",
  "big-picture": "e",
  "app-overview": "e",
  "how-it-works": "e",
  gate: "v",
  hint: "i",
  "rescue-plan": "s",
  "rescue-apply": "o",
  progress: "p",
  advance: "e",
  improve: "a",
  back: "r",
  brief: "b",
  compare: "d",
  "freeze-apply": "o",
  "replay-plan": "j",
  "replay-apply": "o",
};

/** The tool's argv for an action: what the button runs, without the model. */
export function argvOf(action: Action): string[] | null {
  const [name, arg] = action.split(/:(.*)/s) as [string, string | undefined];
  switch (name) {
    case "setup-prefix":
    case "intro-sdd":
    case "intro-skills":
    case "intro-skill-creator":
    case "big-picture":
    case "app-overview":
    case "how-it-works":
    case "improve":
    case "brief":
      return ["screen", name];
    case "back":
      return ["screen", "current"];
    // ⏭ Passer l'intro: its own action, so its hotkey differs from ➡️ Suite's (add-self-guided-intro D3).
    case "skip-intro":
      return ["screen", "big-picture"];
    case "setup-plan":
    case "setup-apply":
      return arg ? [name, "--prefix", arg] : [name];
    case "setup-check":
    case "hint":
    case "rescue-plan":
    case "rescue-apply":
    case "progress":
    case "advance":
    case "freeze-apply":
    case "replay-plan":
    case "replay-apply":
      return [name];
    default:
      return null;
  }
}

/** A menu option as a button: tool actions run the tool, gate and compare go through /dojo. */
export function buttonOf(option: Option): Button {
  const name = option.action.split(":")[0];
  const label = SHORT[option.label] ?? option.label;
  // The suggested prefix (`setup-plan:dp`) is pressed with i, as « initiales ».
  const hotkey = name === "setup-plan" && option.action.includes(":") ? "i" : HOTKEY[name];
  if (option.action === "gate" || option.action === "compare") return { label, hotkey, run: { conductor: option.action } };
  const argv = argvOf(option.action);
  if (!argv) throw new Error(`no command for action "${option.action}"`);
  return { label, hotkey, run: { tool: argv } };
}

const COPY: Button = { label: "📋 Copier le prompt", hotkey: "c", run: { local: "copy" } };
const SHOW: Button = { label: "📋 Voir le prompt", hotkey: "w", run: { local: "show-prompt" } };

// -------------------------------------------------------------------------------------------
// Shared parts

const QUESTION = "❓ Une question ? Tape-la dans le prompt.";
const stepOf = (steps: Step[], n: number) => steps.find((s) => s.step === n)!;
const setupOf = (steps: Step[]) => steps.find((s) => s.kind === "setup")!;
const stars = (n: number) => (n > 0 ? "⭐".repeat(n) : "0 ⭐");
const clock = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** The fixed last line, as the statusline words it. */
export function statusOf(p: Progress | null): string {
  if (!p) return "🥋 SDD Dojo";
  const s = p.summary;
  const where = s.finished ? `${s.belt} parcours terminé` : p.current.step === 0 ? `${s.belt} ${s.title}` : `${s.belt} ${s.title} ${s.position}`;
  return `🥋 ${p.prefix} │ ${where} │ ⭐ ${s.stars} │ 🏆 ${s.achievements}`;
}

/** The frame's title: « ÉTAPE 1/6 · PLAN · dp-plan ». */
export function titleOf(p: Progress | null, steps: Step[]): string {
  if (!p) return "SDD DOJO";
  if (p.finished) return `FIN DU PARCOURS · ${p.prefix}`;
  const step = stepOf(steps, p.current.step);
  if (step.kind === "setup") return `INSTALLATION · ${p.prefix}`;
  return [step.bonus ? "BONUS" : `ÉTAPE ${position(steps, step)}`, step.title.toUpperCase(), ...(step.skill ? [`${p.prefix}-${step.skill}`] : [])].join(" · ");
}

/** 📖 Brief: the step's goal and contract, from `## Bandeau`. */
function briefTab(p: Progress | null, steps: Step[]): Line[] {
  if (!p) return lines(["Pas encore de consigne : commence par 🚀 On commence."]);
  const step = stepOf(steps, p.current.step);
  if (step.kind === "setup" || !step.band) {
    return lines(["🎯 Installer ton sandbox et choisir ton préfixe.", "", "📜 Ce que le gate 00 vérifie : sandbox/, git, npm test vert,", "   le préfixe, le modèle Opus et skill-creator."]);
  }
  // Backticks stay in the band: everyone reads `…` as code.
  const f = (s: string) => fill(s, p.prefix, step);
  // A bonus is not checked: its `- ` lines are what to try, not a contract.
  if (step.bonus) return lines([`🎯 ${f(step.band.goal).replace(/^Objectif\s*:\s*/, "")}`, "", ...step.band.contract.map((c) => `- ${f(c)}`)]);
  return lines([`🎯 ${f(step.band.goal).replace(/^Objectif\s*:\s*/, "")}`, "", "📜 Ce que le gate vérifiera", "", ...step.band.contract.map((c) => `□ ${f(c)}`)]);
}

/** 📊 Progression: this step's attempts, hints and start, stars, belt, achievements, then every step. */
function progressTab(p: Progress | null, steps: Step[], defs: Achievement[]): Line[] {
  if (!p) return lines(["Pas encore de parcours : commence par 🚀 On commence."]);
  const out: string[] = [];
  const r = p.steps[p.current.step];
  if (r && !p.finished && p.current.step !== 0) {
    const opened = r.openedAt ? ` · étape ouverte à ${clock(r.openedAt)}` : "";
    out.push(`Cette étape : ${r.attempts} essai${r.attempts > 1 ? "s" : ""} · ${r.hints} indice${r.hints > 1 ? "s" : ""}${opened}`);
  }
  const belt = beltOf(p, steps);
  out.push(`⭐ ${totalStars(p)} au total · ceinture ${belt} ${BELT_NAMES[belt] ?? ""}`.trimEnd());
  const won = defs.filter((d) => p.achievements.includes(d.id));
  out.push(won.length ? `🏆 ${won.map((d) => `${d.icon} ${d.title}`).join(" · ")} (${won.length}/${defs.length})` : `🏆 aucun succès pour l'instant (0/${defs.length})`);
  out.push("");
  for (const step of steps.filter((s) => s.kind === "phase")) {
    const rec = p.steps[step.step];
    const here = !p.finished && step.step === p.current.step;
    const mark = here ? "▶" : rec?.status === "passed" ? "✓" : "·";
    if (step.bonus) {
      out.push(`${mark} ${step.belt} ${step.title} — bonus, non noté`);
      continue;
    }
    const score = rec?.rescued ? "🛟 ⭐" : rec?.status === "passed" ? stars(rec.stars) : "";
    // The open step's attempts are in the first line; the others keep theirs here.
    const detail = !here && rec && (rec.attempts || rec.hints) ? `  (${rec.attempts} essai${rec.attempts > 1 ? "s" : ""}, ${rec.hints} indice${rec.hints > 1 ? "s" : ""})` : "";
    out.push(`${mark} ${step.belt} ${position(steps, step).padEnd(5)} ${step.title.padEnd(12)} ${score}${detail}`.trimEnd());
  }
  return lines(out);
}

export type Base = { p: Progress | null; steps: Step[]; menu: Menu | null };

let achievements: Achievement[] | null = null;
const defsOnce = () => (achievements ??= loadAchievements());

/** A panel with the shared title, tabs and status around its own Déroulement. */
function make(base: Base, flow: Line[], extra: Partial<Panel> = {}): Panel {
  const { p, steps, menu } = base;
  const defs = defsOnce();
  const prompt = extra.prompt;
  return {
    title: titleOf(p, steps),
    tabs: { flow, brief: briefTab(p, steps), progress: progressTab(p, steps, defs) },
    buttons: [...(menu?.options.map(buttonOf) ?? []), ...(prompt ? [COPY, SHOW] : [])],
    status: statusOf(p),
    ...extra,
  };
}

// -------------------------------------------------------------------------------------------
// Step 0

export function welcomePanel(base: Base): Panel {
  return make(base, lines(setupOf(base.steps).setup!.band.bienvenue));
}

export function prefixPanel(base: Base, suggested: string | null): Panel {
  const flow = lines([
    "🏷 Ton préfixe d'usine : tes skills s'appelleront <préfixe>-plan,",
    "   <préfixe>-implement… 2 à 6 lettres minuscules ou chiffres.",
    suggested ? `   Je te propose tes initiales, ${suggested}, ou tape le tien ci-dessous.` : "   Tape-le ci-dessous (tes initiales, par exemple).",
  ]);
  return make(base, flow, { input: { placeholder: "ton préfixe, puis Entrée", tool: ["setup-plan", "--prefix"], submit: "✅ Valider" } });
}

/** The tree and the commands the setup will run, from the setup plan screen. */
export function setupPlanPanel(base: Base, body: string[]): Panel {
  return make(base, lines(["Voici ce que je vais faire, rien de plus :", "", ...body]));
}

export function setupResultPanel(base: Base, body: string[]): Panel {
  return make(base, lines(body));
}

export function introSddPanel(base: Base): Panel {
  return make(base, lines(setupOf(base.steps).setup!.band.intro.sdd));
}

export function introSkillsPanel(base: Base): Panel {
  return make(base, lines(setupOf(base.steps).setup!.band.intro.skills));
}

export function introSkillCreatorPanel(base: Base): Panel {
  return make(base, lines(setupOf(base.steps).setup!.band.intro.skillCreator));
}

export function bigPicturePanel(base: Base): Panel {
  return make(base, lines(setupOf(base.steps).setup!.band.vueEnsemble));
}

export function appOverviewPanel(base: Base): Panel {
  return make(base, lines(setupOf(base.steps).setup!.band.appTickets));
}

export function howItWorksPanel(base: Base): Panel {
  return make(base, lines(setupOf(base.steps).setup!.band.commentCaMarche));
}

// -------------------------------------------------------------------------------------------
// Phase steps

const repoDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** Where the tool writes a step's prompt: `.dojo/prompts/step-N.txt`. */
export const promptPath = (step: number) => join(stateDir(), "prompts", `step-${step}.txt`);

/** The prompt to paste, prefix filled in, and its file as the participant sees it from the clone. */
function promptOf(p: Progress, steps: Step[]): Panel["prompt"] {
  const step = stepOf(steps, p.current.step);
  if (step.kind !== "phase" || !step.prompt) return undefined;
  return { text: fill(step.prompt, p.prefix, step), file: relative(repoDir, promptPath(step.step)) };
}

/** A step brief: the ①–⑤ loop of `## Bandeau` and the question line. */
export function briefPanel(base: Base & { p: Progress }): Panel {
  const { p, steps } = base;
  const step = stepOf(steps, p.current.step);
  const flow = lines([...(step.band?.flow ?? []).map((l) => fill(l, p.prefix, step)), "", QUESTION]);
  return make(base, flow, { prompt: promptOf(p, steps) });
}

/** The freeze confirmation: no prompt yet, the brief comes once the plan is committed. */
export function freezePanel(base: Base & { p: Progress }, body: string[]): Panel {
  return make(base, lines(body));
}

/** Any other screen of a phase step: its own Déroulement, the prompt still at hand. */
export function stepPanel(base: Base & { p: Progress }, body: string[]): Panel {
  const { p, steps } = base;
  const prompt = p.finished ? undefined : promptOf(p, steps);
  return make(base, lines(body), prompt ? { prompt } : {});
}

// -------------------------------------------------------------------------------------------
// On disk: what the band reads

/** `.dojo/panel.json`: the band's whole content. */
export const panelFile = () => join(stateDir(), "panel.json");

/** Writes a temp file, then renames it over, so the band never reads half a panel. */
function writeAtomic(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    writeFileSync(tmp, text);
    renameSync(tmp, file);
  } finally {
    rmSync(tmp, { force: true });
  }
}

/** Writes the panel, and its prompt to `.dojo/prompts/step-N.txt` when it has one. */
export function writePanel(panel: Panel): void {
  if (panel.prompt) writeAtomic(resolve(repoDir, panel.prompt.file), `${panel.prompt.text}\n`);
  writeAtomic(panelFile(), `${JSON.stringify(panel, null, 2)}\n`);
}

/** Keeps the panel on screen with one line saying why the last action was refused. */
export function noteOnPanel(message: string): void {
  try {
    if (!existsSync(panelFile())) return;
    const panel = JSON.parse(readFileSync(panelFile(), "utf8")) as Panel;
    writeAtomic(panelFile(), `${JSON.stringify({ ...panel, note: { text: `✗ ${message}`, tone: "ko" } }, null, 2)}\n`);
  } catch {
    // An unreadable panel stays as it is: the band says to type /dojo.
  }
}

// -------------------------------------------------------------------------------------------
// Drawing as text: the gallery and the size test draw a panel as the band does.

const TAB_LABELS: [Tab, string, string][] = [
  ["flow", "1", "🧭 Déroulement"],
  ["brief", "2", "📖 Brief"],
  ["progress", "3", "📊 Progression"],
];

/** How the band draws a call to action: `[ ✅ Vérifier ]` (its hotkey works once the band has the focus). */
export const ctaText = (b: Button) => `[ ${b.label} ]`;

/** The prompt's own buttons (📋 Copier, 📋 Voir), drawn on a row of their own. */
export const isPromptButton = (b: Button) => "local" in b.run;

/** The rows of buttons: the prompt's row first (it comes before the rest), an empty row, then the menu. */
export function buttonRows(buttons: Button[], width = WIDTH): string[] {
  const menu = ctaRows(buttons.filter((b) => !isPromptButton(b)), width);
  const prompt = ctaRows(buttons.filter(isPromptButton), width);
  return prompt.length && menu.length ? [...prompt, "", ...menu] : [...prompt, ...menu];
}

function ctaRows(buttons: Button[], width: number): string[] {
  const rows: string[] = [];
  let row = "";
  for (const b of buttons) {
    const cell = ctaText(b);
    if (row && columns(`${row}  ${cell}`) > width) {
      rows.push(row);
      row = cell;
    } else row = row ? `${row}  ${cell}` : cell;
  }
  if (row) rows.push(row);
  return rows;
}

/** The tab row, and under it a rule thick under the open tab: the mod draws the same. */
export function tabRows(tab: Tab | "prompt", width = WIDTH): [string, string] {
  let row = "";
  let rule = "";
  for (const [id, key, label] of TAB_LABELS) {
    const cell = `${key}: ${label}`;
    const gap = row ? "    " : "";
    row += gap + cell;
    rule += "─".repeat(gap.length) + (id === tab ? "━" : "─").repeat(columns(cell));
  }
  return [row, rule + "─".repeat(Math.max(0, width - columns(rule)))];
}

/** The band's rows for one tab, inside its frame: title, tabs, body, buttons, status, with air. */
export function panelRows(panel: Panel, tab: Tab): string[] {
  // Wrapped as the band wraps them in an 80-column terminal.
  const body = panel.tabs[tab].map(lineText).flatMap((l) => wrap(l));
  const input = panel.input ? [`› ${panel.input.placeholder}`, ""] : [];
  return [
    panel.title,
    "",
    ...tabRows(tab),
    "",
    ...body,
    "",
    ...input,
    ...buttonRows(panel.buttons),
    "",
    ...(panel.note ? [lineText(panel.note)] : []),
    panel.status,
  ];
}

/** A panel as the band draws it, in its rounded frame. */
export function drawPanel(panel: Panel, tab: Tab): string {
  const rows = panelRows(panel, tab);
  const inner = Math.max(WIDTH, ...rows.map(columns));
  return [
    `╭${"─".repeat(inner + 2)}╮`,
    ...rows.map((r) => `│ ${r}${" ".repeat(Math.max(0, inner - columns(r)))} │`),
    `╰${"─".repeat(inner + 2)}╯`,
  ].join("\n");
}
