// Every screen of a content root, rendered from scripted journeys: the snapshot tests and
// `npm run dojo -- screens --all` (the author's review file) share it.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Check, GateResult } from "../gates/lib/types";
import { fill, loadSteps, type Step } from "./content";
import { stateDir, type Progress } from "./progress";
import { planRescue, readNote } from "./rescue";
import { advance, initProgress, loadAchievements, recordGate, recordRescue, serveHint } from "./scoring";
import {
  briefScreen,
  endScreen,
  gateResultScreen,
  hintScreen,
  improveScreen,
  menuScreen,
  progressScreen,
  rescueDoneScreen,
  rescuePlanScreen,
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

/** Every screen of the content's first step, in the order a participant may meet them. */
export function gallery(contentRoot: string): { name: string; out: ScreenOutput }[] {
  const steps = loadSteps(contentRoot);
  const defs = loadAchievements();
  const prefix = "dp";
  const fresh = () => initProgress({ prefix, sandboxPath: "../sandbox", contentRoot, now: NOW }, steps);
  const step = steps[0];
  const r = results(step, prefix);
  const shots: { name: string; out: ScreenOutput }[] = [];
  const shot = (name: string, out: ScreenOutput) => shots.push({ name, out });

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

export function galleryText(contentRoot: string): string {
  return gallery(contentRoot)
    .map(({ name, out }) => `${"=".repeat(20)} ${name} ${"=".repeat(Math.max(3, 40 - name.length))}\n\n${render(out)}\n`)
    .join("\n");
}

/** Writes `.dojo/screens-<content>.txt` and returns its path. */
export function writeGallery(contentRoot: string): string {
  const name = contentRoot === "." ? "steps" : basename(contentRoot);
  const file = join(stateDir(), `screens-${name}.txt`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, galleryText(contentRoot));
  return file;
}

export type { Progress };
