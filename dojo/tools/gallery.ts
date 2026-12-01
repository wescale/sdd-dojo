// Every screen of a content root, rendered from scripted journeys: the snapshot tests and
// `npm run dojo -- screens --all` (the author's review file) share it.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Check, GateResult } from "../gates/lib/types";
import { fill, freezePhase, loadSteps, type Step } from "./content";
import { newRecord, stateDir, type Progress } from "./progress";
import { planRescue, readNote } from "./rescue";
import { advance, initProgress, loadAchievements, recordGate, recordRescue, recordSetup, serveHint, summarize } from "./scoring";
import { planSetup } from "./setup";
import { applyFreeze, planFreeze, planReplay } from "./checkpoint";
import { drawPanel, panelRows, type Tab } from "./panel";
import {
  appOverviewScreen,
  bigPictureScreen,
  briefScreen,
  endScreen,
  freezeScreen,
  gateResultScreen,
  hintScreen,
  howItWorksScreen,
  introSddScreen,
  introSkillCreatorScreen,
  introSkillsScreen,
  improveScreen,
  menuScreen,
  prefixScreen,
  progressScreen,
  replayScreen,
  rescueDoneScreen,
  rescuePlanScreen,
  setupPlanScreen,
  setupResultScreen,
  welcomeScreen,
  type ScreenOutput,
} from "./screens";

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const NOW = "2026-10-30T10:00:00.000Z";

/** Screen text followed by its menu, as the participant sees it. */
export function render(out: ScreenOutput): string {
  const menu = out.menu ? ["", `❯ ${out.menu.question}`, ...out.menu.options.map((o) => `  ${o.key} ${o.label}`)] : [];
  return [out.text, ...menu].join("\n");
}

/** Runner results that look like the step's own checks: one per contract line. */
function results(step: Step, prefix: string) {
  const checks: Check[] = step.contrat.map((line, i) => ({ id: `contrat-${i + 1}`, ok: true, msg: fill(line, prefix, step).replace(/`/g, "") }));
  const fail: GateResult = { step: step.step, verdict: "FAIL", checks: checks.map((c, i) => (i === checks.length - 1 ? { ...c, ok: false, msg: `manquant : ${c.msg}` } : c)) };
  return { pass: { step: step.step, verdict: "PASS", checks } as GateResult, fail };
}

const judge = (quality: boolean, touch: string | null) => ({
  quality,
  touch,
  good: ["Ta note reprend le besoin du ticket en trois lignes, avec tes mots."],
  missing: quality ? [] : ["Tes risques restent généraux : nomme une règle ou une borne du ticket."],
  tip: touch ? "" : "Ajoute une règle à toi : une section « Questions ouvertes », par exemple.",
});

/** A sandbox for the rescue screens: the template, a git repo, and a participant skill and note. */
function participantSandbox(prefix: string, skill: string | null): string {
  const sandbox = mkdtempSync(join(tmpdir(), "dojo-gallery-"));
  cpSync(join(dojoDir, "sandbox-template"), sandbox, { recursive: true, filter: (src) => !src.includes("node_modules") });
  if (skill) {
    mkdirSync(join(sandbox, `.claude/skills/${prefix}-${skill}`), { recursive: true });
    writeFileSync(join(sandbox, `.claude/skills/${prefix}-${skill}/SKILL.md`), `---\nname: ${prefix}-${skill}\ndescription: mine\n---\n`);
  }
  mkdirSync(join(sandbox, ".sdd/notes"), { recursive: true });
  writeFileSync(join(sandbox, ".sdd/notes/T1.md"), "# Ma note\n");
  spawnSync("git", ["init", "-q"], { cwd: sandbox });
  return sandbox;
}

type Shot = { name: string; out: ScreenOutput };

/** Gate 00's checks as the gate words them, all green but for `fail`. */
function setupChecks(fail: "skill-creator" | "deps" | null): Check[] {
  const checks: Check[] = [
    { id: "sandbox", ok: true, msg: "sandbox/ existe" },
    { id: "template", ok: true, msg: "les fichiers de l'app Catalog sont là" },
    { id: "git", ok: true, msg: "dépôt git, 1 commit(s)" },
    fail === "deps" ? { id: "deps", ok: false, msg: "node_modules manque : lance npm ci dans sandbox/" } : { id: "deps", ok: true, msg: "node_modules est installé" },
    ...(fail === "deps" ? [] : [{ id: "tests", ok: true, msg: "npm test est vert (83 passed (83))" }]),
    { id: "prefix", ok: true, msg: "préfixe dp : tes skills s'appelleront dp-plan, dp-implement…" },
    { id: "guard", ok: true, msg: "le sandbox ne peut pas lire dojo/ (garde-fou en place)" },
    { id: "opus", ok: true, msg: ".claude/settings.json fixe le modèle Opus" },
    fail === "skill-creator"
      ? { id: "skill-creator", ok: false, msg: "skill-creator est introuvable. Dans le terminal 2 (claude), tape :\n  /plugin install skill-creator@claude-plugins-official" }
      : { id: "skill-creator", ok: true, msg: "skill-creator est installé" },
  ];
  return checks;
}

/** Step 0's screens: welcome, prefix, plan, gate 00 results, the intro, big picture, how it works. */
function setupGallery(contentRoot: string, steps: Step[]): Shot[] {
  const shots: Shot[] = [];
  const shot = (name: string, out: ScreenOutput) => shots.push({ name, out });
  shot("accueil", welcomeScreen(steps));
  shot("préfixe (initiales proposées)", prefixScreen(steps, "dp"));
  shot("préfixe (sans nom git)", prefixScreen(steps, null));
  const parent = mkdtempSync(join(tmpdir(), "dojo-gallery-"));
  try {
    shot("plan d'installation (nouveau sandbox)", setupPlanScreen(steps, planSetup({ prefix: "dp", sandbox: join(parent, "sandbox"), shown: "../sandbox" })));
    cpSync(join(dojoDir, "sandbox-template"), join(parent, "sandbox"), { recursive: true, filter: (src) => !src.includes("node_modules") });
    mkdirSync(join(parent, "sandbox/.git"));
    shot("plan d'installation (sandbox existant)", setupPlanScreen(steps, planSetup({ prefix: "dp", sandbox: join(parent, "sandbox"), shown: "../sandbox" })));
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
  const journey = () => initProgress({ prefix: "dp", sandboxPath: "../sandbox", contentRoot, now: NOW, screen: "setup" }, steps);
  const result = (fail: "skill-creator" | "deps" | null) => {
    const checks = setupChecks(fail);
    return { step: 0, verdict: checks.every((c) => c.ok) ? "PASS" : "FAIL", checks } as GateResult;
  };
  const noSkillCreator = journey();
  recordSetup(noSkillCreator, steps, result("skill-creator"), NOW);
  shot("gate 00 FAIL (skill-creator manquant)", setupResultScreen(noSkillCreator, steps));
  const offline = journey();
  offline.setupError = {
    label: "installe les dépendances (lockfile)",
    command: "npm ci",
    lines: ["npm error code ENOTFOUND", "npm error network request to https://registry.npmjs.org/express failed", "npm error network This is a problem related to network connectivity."],
  };
  recordSetup(offline, steps, result("deps"), NOW);
  shot("gate 00 FAIL (npm ci en échec)", setupResultScreen(offline, steps));
  const ok = journey();
  recordSetup(ok, steps, result(null), NOW);
  shot("gate 00 PASS", setupResultScreen(ok, steps));
  shot("pourquoi le SDD", introSddScreen(steps));
  shot("tes skills", introSkillsScreen(steps));
  shot("skill-creator", introSkillCreatorScreen(steps));
  shot("vue d'ensemble", bigPictureScreen(steps));
  shot("l'app et les tickets", appOverviewScreen(steps));
  shot("comment ça marche", howItWorksScreen(steps));
  return shots;
}

/** The phase step a gallery renders: `step`, or the first phase step. */
export function galleryStep(steps: Step[], step?: number): Step | undefined {
  return steps.find((s) => s.kind === "phase" && (step === undefined || s.step === step));
}

const git = (cwd: string, ...args: string[]) => spawnSync("git", ["-c", "user.name=g", "-c", "user.email=g@g", ...args], { cwd, encoding: "utf8" });

/** The gallery names of a freeze step's two shots, by the phase its freeze closes. */
const FREEZE_SHOTS: Record<string, [string, string]> = {
  plan: ["plan figé", "le plan"],
  implement: ["code figé", "le code"],
  review: ["revue figée", "la revue"],
};

/**
 * A freeze step's own screens, from a throwaway sandbox: the freeze before the brief, and the
 * replay after a run of the skill. Returns the plan commit the journey then holds.
 */
function checkpointShots(step: Step, prefix: string, p: Progress, steps: Step[], shot: (name: string, out: ScreenOutput) => void): string {
  const sandbox = mkdtempSync(join(tmpdir(), "dojo-gallery-"));
  try {
    cpSync(join(dojoDir, "sandbox-template"), sandbox, { recursive: true, filter: (src) => !src.includes("node_modules") });
    git(sandbox, "init", "-q");
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", "initial catalog app");
    const plan = `.sdd/changes/${step.ticket!.toLowerCase()}-list-environment-deploys`;
    for (const f of ["proposal.md", "spec-delta.md", "tasks.md"]) {
      mkdirSync(join(sandbox, plan), { recursive: true });
      writeFileSync(join(sandbox, plan, f), `# ${f}\n`);
    }
    p.current.screen = "freeze";
    const phase = freezePhase(steps, step.step);
    const [frozen, back] = FREEZE_SHOTS[phase] ?? FREEZE_SHOTS.implement;
    if (phase !== "plan") {
      mkdirSync(join(sandbox, "src/routes"), { recursive: true });
      writeFileSync(join(sandbox, "src/routes/environments.ts"), "export {};\n");
    }
    if (phase === "review") writeFileSync(join(sandbox, plan, "review.md"), "## Pass 1\n");
    const freeze = planFreeze({ sandbox, ticket: step.ticket!, prefix, phase });
    shot(`${frozen} : avant le commit`, freezeScreen(p, steps, freeze));
    const sha = applyFreeze(freeze);
    if (phase === "review") {
      // An archive run: the change moves to the dated folder, a living spec appears.
      mkdirSync(join(sandbox, ".sdd/archive"), { recursive: true });
      git(sandbox, "mv", plan, `.sdd/archive/2026-11-04-${plan.split("/").pop()}`);
      mkdirSync(join(sandbox, ".sdd/specs/deploys"), { recursive: true });
      writeFileSync(join(sandbox, ".sdd/specs/deploys/spec.md"), "# deploys\n");
    } else {
      mkdirSync(join(sandbox, "src/routes"), { recursive: true });
      writeFileSync(join(sandbox, "src/routes/environments.ts"), "export const run = 1;\n");
      if (phase !== "plan") writeFileSync(join(sandbox, plan, "review.md"), "## Pass 1\n");
    }
    git(sandbox, "add", "-A");
    git(sandbox, "commit", "-q", "-m", `feat(${step.ticket!.toLowerCase()}): run`);
    writeFileSync(join(sandbox, "notes-perso.txt"), "x\n");
    p.steps[step.step].planCommit = sha;
    p.current.screen = "replay";
    shot(`🔄 rejouer ${step.ticket} : ${back}`, replayScreen(p, steps, planReplay({ sandbox, ticket: step.ticket!, commit: sha })));
    p.current.screen = "brief";
    return sha;
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

/**
 * Every screen of the content: step 0's before the first phase step, then those of the phase
 * step (`step`, or the first one), in the order a participant may meet them.
 */
export function gallery(contentRoot: string, stepNumber?: number): Shot[] {
  const steps = loadSteps(contentRoot);
  const defs = loadAchievements();
  const prefix = "dp";
  const step = galleryStep(steps, stepNumber);
  const first = step === galleryStep(steps);
  const shots: Shot[] = first && steps.some((s) => s.kind === "setup") ? setupGallery(contentRoot, steps) : [];
  const shot = (name: string, out: ScreenOutput) => shots.push({ name, out });
  if (!step) return shots;
  // The phase step's journey starts on its brief, as after `advance` from the step before.
  let planCommit: string | undefined;
  const fresh = () => {
    const p = initProgress({ prefix, sandboxPath: "../sandbox", contentRoot, now: NOW }, steps);
    for (const s of steps.filter((s) => s.step < step.step)) p.steps[s.step] = { ...newRecord(), status: "passed", attempts: 1, stars: s.step ? 1 : 0 };
    p.current = { step: step.step, screen: "brief" };
    p.steps[step.step] = { ...newRecord(), openedAt: NOW, ...(planCommit ? { planCommit } : {}) };
    p.summary = summarize(p, steps);
    return p;
  };
  // A bonus step is not checked (add-bonus-retro D2): its brief, a hint, then 🏁 to the end.
  if (step.bonus) {
    const b = fresh();
    shot("brief", briefScreen(b, steps));
    shot("menu (reprise)", menuScreen(b, steps));
    const h = serveHint(b, steps);
    shot(`indice ${h.level}`, hintScreen(b, steps, h.level, h.text));
    shot("progression", progressScreen(b, steps, defs));
    advance(b, steps);
    if (b.finished) shot("fin du parcours (🏁)", endScreen(b, steps, defs));
    else shot("étape suivante", briefScreen(b, steps));
    return shots;
  }
  const r = results(step, prefix);

  if (step.freeze) planCommit = checkpointShots(step, prefix, fresh(), steps, shot);
  const p = fresh();
  shot("brief", briefScreen(p, steps));
  shot("menu (reprise)", menuScreen(p, steps));
  for (let i = 1; i <= 4; i++) {
    const h = serveHint(p, steps);
    shot(`indice ${i}`, hintScreen(p, steps, h.level, h.text));
  }
  recordGate(p, steps, { verdict: "FAIL", checks: r.fail.checks, tip: "Dis à ton skill d'écrire une section ## Risques avec au moins deux risques." }, r.fail, NOW, defs);
  shot("gate FAIL", gateResultScreen(p, steps, defs));
  recordGate(p, steps, { verdict: "PASS", checks: r.pass.checks, judge: judge(false, null) }, r.pass, NOW, defs);
  shot("gate PASS ⭐ (premier sang, ceinture)", gateResultScreen(p, steps, defs));
  if (step.ameliorer) shot("améliorer après ⭐", improveScreen(p, steps));
  // What 🔄 Rejouer and « Bon retour » show below ⭐⭐⭐: the brief, ⭐ Améliorer still there.
  if (step.freeze && step.ticket) shot(`brief après ⭐ (🔄 Rejouer ${step.ticket}, reprise)`, briefScreen(p, steps));
  recordGate(p, steps, { verdict: "PASS", checks: r.pass.checks, judge: judge(true, null) }, r.pass, NOW, defs);
  shot("gate PASS ⭐⭐", gateResultScreen(p, steps, defs));
  shot("améliorer pour la 3ᵉ étoile", improveScreen(p, steps));
  recordGate(p, steps, { verdict: "PASS", checks: r.pass.checks, judge: judge(true, "Each risk names the acceptance criterion it comes from.") }, r.pass, NOW, defs);
  shot("gate PASS ⭐⭐⭐ (forgeron)", gateResultScreen(p, steps, defs));
  recordGate(p, steps, { verdict: "PASS", checks: r.pass.checks, judge: judge(false, null) }, r.pass, NOW, defs);
  shot("gate PASS ⭐ après ⭐⭐⭐ (meilleur gardé)", gateResultScreen(p, steps, defs));
  recordGate(p, steps, { verdict: "FAIL", checks: r.fail.checks, tip: "Ta note a perdu sa section ## Risques." }, r.fail, NOW, defs);
  shot("gate FAIL après un PASS", gateResultScreen(p, steps, defs));
  shot("menu de l'étape validée", menuScreen(p, steps));
  shot("progression", progressScreen(p, steps, defs));

  const dropped = fresh();
  recordGate(dropped, steps, { verdict: "PASS", checks: r.fail.checks, judge: judge(true, null) }, r.fail, NOW, defs);
  shot("juge écarté (annonçait PASS, le script dit FAIL)", gateResultScreen(dropped, steps, defs));
  const malformed = fresh();
  recordGate(malformed, steps, { verdict: "PASS", stars: 3 }, r.pass, NOW, defs);
  shot("juge écarté (réponse invalide)", gateResultScreen(malformed, steps, defs));

  const rescued = fresh();
  const sandbox = participantSandbox(prefix, step.skill);
  try {
    const plan = planRescue({ step: step.step, prefix, sandbox, contentRoot });
    shot("sauve-moi : le plan", rescuePlanScreen(rescued, steps, plan, `${contentRoot === "." ? "" : `${contentRoot}/`}solutions`.replace(/^\//, "")));
    recordRescue(rescued, steps, step.step, NOW, defs, { mineDir: plan.mineDir, paths: [...plan.moved, ...plan.overwrite, ...plan.remove] });
    shot("sauve-moi : fait", rescueDoneScreen(rescued, steps, defs, readNote(contentRoot, step.step)));
    shot("menu de l'étape sauvée", menuScreen(rescued, steps));
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }

  advance(p, steps);
  if (p.finished) shot("fin du parcours", endScreen(p, steps, defs));
  else shot("étape suivante", briefScreen(p, steps));
  shot("progression (fin)", progressScreen(p, steps, defs));
  return shots;
}

export function galleryText(contentRoot: string, step?: number): string {
  return gallery(contentRoot, step)
    .map(({ name, out }) => `${"=".repeat(20)} ${name} ${"=".repeat(Math.max(3, 40 - name.length))}\n\n${render(out)}\n`)
    .join("\n");
}

const TABS: [Tab, string][] = [
  ["flow", "🧭 Déroulement"],
  ["brief", "📖 Brief"],
  ["progress", "📊 Progression"],
];

/** Every panel drawn as the band would, each tab in turn, with its height in rows. */
export function panelGalleryText(contentRoot: string, step?: number): string {
  return gallery(contentRoot, step)
    .map(({ name, out }) => {
      const heights = TABS.map(([tab, label]) => `${label} ${panelRows(out.panel, tab).length + 2}`).join(" · ");
      const extra = [
        ...(out.panel.prompt ? [`📋 Prompt (${out.panel.prompt.file}) :`, ...out.panel.prompt.text.split("\n").map((l) => `   ${l}`)] : []),
        ...out.panel.buttons.map((b) => `   ${b.hotkey}: ${b.label}  →  ${JSON.stringify(b.run)}`),
        ...(out.panel.input ? [`   champ : « ${out.panel.input.placeholder} »  →  ${JSON.stringify(out.panel.input.tool)} + valeur`] : []),
      ];
      return [`${"=".repeat(20)} ${name} ${"=".repeat(Math.max(3, 40 - name.length))}`, `hauteur (lignes, cadre compris) : ${heights}`, "", ...TABS.flatMap(([tab]) => [drawPanel(out.panel, tab), ""]), ...extra, ""].join("\n");
    })
    .join("\n");
}

/**
 * Writes `.dojo/screens-<content>.txt` (`screens-step-<n>.txt` for the real steps, `n` the
 * rendered step) and `.dojo/panels-<…>.txt`, every panel as the band draws it, and returns the
 * first path.
 */
export function writeGallery(contentRoot: string, step?: number): string {
  const name = contentRoot === "." ? `step-${galleryStep(loadSteps(contentRoot), step)?.step ?? 0}` : basename(contentRoot);
  const file = join(stateDir(), `screens-${name}.txt`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, galleryText(contentRoot, step));
  writeFileSync(join(stateDir(), `panels-${name}.txt`), panelGalleryText(contentRoot, step));
  return file;
}

export type { Progress };
