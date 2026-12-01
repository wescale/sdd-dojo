// Every screen the conductor prints (design D1): `{ text, menu }`, the same for everyone.
// `text` is printed verbatim in a code block, so layout is plain text: no markdown.
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fill, freezePhase, position, type Step } from "./content";
import type { Progress } from "./progress";
import type { RescuePlan } from "./rescue";
import { planFreeze, planReplay, type FreezePlan, type ReplayPlan } from "./checkpoint";
import { BELT_NAMES, beltOf, totalStars, type Achievement } from "./scoring";
import { planSetup, type SetupPlan } from "./setup";
import {
  appOverviewPanel,
  bigPicturePanel,
  briefPanel,
  freezePanel,
  howItWorksPanel,
  introSddPanel,
  introSkillCreatorPanel,
  introSkillsPanel,
  prefixPanel,
  setupPlanPanel,
  setupResultPanel,
  stepPanel,
  welcomePanel,
  type Panel,
} from "./panel";

/** Step 0's actions. `setup-plan` and `setup-apply` carry the prefix: `setup-plan:dp`. */
export type SetupAction =
  | "setup-prefix"
  | "setup-plan"
  | "setup-apply"
  | "setup-check"
  | "intro-sdd"
  | "intro-skills"
  | "intro-skill-creator"
  | "skip-intro"
  | "big-picture"
  | "app-overview"
  | "how-it-works";

export type Action =
  | SetupAction
  | `setup-plan:${string}`
  | `setup-apply:${string}`
  | "gate"
  | "hint"
  | "rescue-plan"
  | "rescue-apply"
  | "progress"
  | "advance"
  | "improve"
  | "back"
  | "brief"
  | "compare"
  | "freeze-apply"
  | "replay-plan"
  | "replay-apply";
export type Option = { key: string; label: string; description: string; action: Action };
export type Menu = { question: string; options: Option[] };
export type ScreenOutput = { screen: string; text: string; menu: Menu | null; panel: Panel };

const WIDTH = 63;
const RULE = "━".repeat(WIDTH);
const ASK = "(…ou pose-moi une question)";

/** Terminal columns: emoji and belts take two. */
const columns = (s: string) => [...s].reduce((n, ch) => n + ((ch.codePointAt(0) ?? 0) >= 0x1f000 || "⚪⚫⭐⏱".includes(ch) ? 2 : 1), 0);
const stripTicks = (s: string) => s.replace(/`([^`]+)`/g, "$1");
const stars = (n: number) => (n > 0 ? "⭐".repeat(n) : "0 ⭐");
const keys = "ABCDEF";

/** Screen text as band lines: the common indent dropped, rules and blank edges too. */
const body = (text: string | string[]) => {
  const out = (Array.isArray(text) ? text : text.split("\n")).filter((l) => !/^[━─]+$/.test(l));
  while (out.length && !out[0].trim()) out.shift();
  while (out.length && !out[out.length - 1].trim()) out.pop();
  const indent = Math.min(...out.filter((l) => l.trim()).map((l) => /^ */.exec(l)![0].length));
  return out.map((l) => l.slice(Math.min(indent, /^ */.exec(l)![0].length)));
};

/** A hard-wrapped paragraph of a step file as one line per paragraph, for the band to wrap. */
const reflow = (text: string) =>
  text
    .split(/\r?\n\s*\r?\n/)
    .flatMap((para, i) => [...(i ? [""] : []), para.split(/\r?\n/).map((l) => l.trim()).join(" ")]);

/** The line under each menu option, by action name (before any `:<arg>`). */
const DESCRIPTIONS: Record<string, string> = {
  "setup-prefix": "Le préfixe de tes skills, puis je te montre ce que je vais créer",
  "setup-plan": "Je te montre ce que je vais créer : rien ne se lance sans ton accord",
  "setup-apply": "Copie, npm ci, git init et commit, puis les tests (≈ 1 min)",
  "setup-check": "Je relance les vérifications, sans rien réinstaller",
  "intro-sdd": "Pourquoi garder ton intention dans des fichiers",
  "intro-skills": "Ce qu'un skill capture, et les briques d'une usine",
  "intro-skill-creator": "Le skill qui t'aide à écrire les tiens",
  "skip-intro": "Tu connais déjà ces idées : direction la vue d'ensemble",
  "big-picture": "L'usine que tu vas construire, les deux terminaux, la boucle",
  "app-overview": "L'app Catalog et les trois tickets du backlog",
  "how-it-works": "Comment on avance ensemble dans le dojo",
  gate: "Le dojo vérifie ton sandbox, puis le juge note ton skill (≈ 1 min)",
  hint: "Le prochain des 3 indices. Un indice ne coûte aucune étoile",
  "rescue-plan": "Je te montre d'abord ce que je ferais, rien ne change sans ton accord",
  "rescue-apply": "J'installe la référence et je mets tes fichiers de côté dans .mine/",
  progress: "Tes étoiles, tes ceintures et tes succès",
  advance: "On passe à la suite. Le résultat de cette étape est alors figé",
  improve: "Vise ⭐⭐⭐ avec une règle à toi. Ton meilleur résultat est gardé",
  back: "Revenir où tu en étais",
  brief: "Réafficher la consigne de l'étape",
  compare: "Le tuteur t'explique ce que la référence fait autrement",
  "freeze-apply": "Je commite ton plan : c'est le point de départ de l'étape",
  "replay-plan": "Je te montre d'abord ce que je remets au commit du plan",
  "replay-apply": "Code, tests et cases reviennent au plan ; ton skill reste",
};

/** Exported for the conductor's context and the tests. A third item overrides the description. */
export function menu(question: string, options: ([string, Action] | [string, Action, string])[]): Menu {
  return {
    question: `${question}   ${ASK}`,
    options: options.map(([label, action, description], i) => ({ key: keys[i], label, description: description ?? DESCRIPTIONS[action.split(":")[0]], action })),
  };
}

const stepOf = (steps: Step[], n: number) => steps.find((s) => s.step === n)!;
const nextStep = (steps: Step[], n: number) => steps.find((s) => s.step > n) ?? null;

/** « 🟡 ÉTAPE 1/5 — PLAN », or « ★ BONUS — RETRO » for a bonus step. */
const where = (step: Step, steps: Step[]) =>
  step.bonus ? ` ${step.belt} BONUS — ${step.title.toUpperCase()}` : ` ${step.belt} ÉTAPE ${position(steps, step)} — ${step.title.toUpperCase()}`;

function header(step: Step, steps: Step[]): string {
  const left = where(step, steps);
  const right = `⏱ ~${step.minutes} min`;
  const gap = Math.max(2, WIDTH - columns(left) - columns(right));
  return [RULE, `${left}${" ".repeat(gap)}${right}`, RULE].join("\n");
}

/** A paragraph: first line after `lead`, the next ones aligned under it. */
function paragraph(lead: string, text: string): string {
  const pad = " ".repeat(columns(lead));
  return text
    .split(/\r?\n/)
    .map((line, i) => (i === 0 ? lead : pad) + line)
    .join("\n");
}

/**
 * How the band names the commit a `freeze` step starts from, by the phase it closes: the plan
 * before step 2, the implemented code before step 3, the reviewed code before step 4.
 */
export type BaseWords = {
  /** « ton plan T1 », « ton code T1 ». */
  what: (ticket: string) => string;
  /** « au plan », « au code implémenté ». */
  back: string;
  /** « le plan », « ce commit »: what later commits come after. */
  after: string;
  /** The lines under a result that say to replay, then rerun `run` (`/dp-review T1`). */
  retry: (ticket: string, run: string) => string[];
  /** What the freeze commit is for (one paragraph per line: the band wraps it). */
  freezeWhy: (ticket: string) => string[];
  /** What a replay drops and keeps. */
  replayWhat: [string, string];
  /** The note once the freeze commit is made: « Plan commité ». */
  committed: string;
  /** The menu descriptions of the freeze and replay buttons. */
  freezeApply: string;
  replayPlan: string;
  replayApply: string;
};

const BASE_WORDS: Record<string, BaseWords> = {
  plan: {
    what: (t) => `ton plan ${t}`,
    back: "au plan",
    after: "le plan",
    retry: (t, run) => [`  Skill corrigé ? Clique 🔄 Rejouer ${t} : le code revient au plan, ton skill reste. Puis session neuve, ${run}, et revalide.`],
    freezeWhy: (t) => [
      `    Je commite ton sandbox tel qu'il est, plan compris. Ce commit est le départ de ${t} : le gate compte les commits faits après, et 🔄 Rejouer ${t} y revient. Ton usine (.claude/) n'est pas commitée.`,
    ],
    replayWhat: ["    src/, tests/ et .sdd/ reviennent à l'état du plan, cases décochées. Ton skill reste : git ignore .claude/, je n'y touche pas."],
    committed: "Plan commité",
    freezeApply: DESCRIPTIONS["freeze-apply"],
    replayPlan: DESCRIPTIONS["replay-plan"],
    replayApply: DESCRIPTIONS["replay-apply"],
  },
  implement: {
    what: (t) => `ton code ${t}`,
    back: "au code implémenté",
    after: "ce commit",
    retry: (t, run) => [
      `  Skill corrigé ? Clique 🔄 Rejouer ${t} : la revue et ses corrections partent, le code revient au commit « dojo: implement ${t} », ton usine reste. Puis session neuve, ${run}, et revalide.`,
    ],
    freezeWhy: (t) => [
      `    Je commite ton code tel quel : c'est la base de la revue. 🔄 Rejouer ${t} y revient. Le gate compte les commits faits après. Ton usine (.claude/) n'est pas commitée.`,
    ],
    replayWhat: ["    review.md et les corrections disparaissent ; ton usine (skill, agents) reste : git ignore .claude/, je n'y touche pas."],
    committed: "Code commité",
    freezeApply: "Je commite ton code : c'est la base de la revue",
    replayPlan: "Je te montre d'abord ce que je remets au code implémenté",
    replayApply: "La revue et ses corrections partent ; ton usine reste",
  },
  review: {
    what: (t) => `ta revue ${t}`,
    back: "à la revue",
    after: "ce commit",
    retry: (t, run) => [
      `  Skill corrigé ? Clique 🔄 Rejouer ${t} : le changement revient dans .sdd/changes/, l'archive repart, ton usine reste. Puis session neuve, ${run}, et revalide.`,
    ],
    freezeWhy: (t) => [
      `    Je commite ton sandbox tel quel, revue comprise : c'est la base de l'archive. 🔄 Rejouer ${t} y revient. Le gate compte les commits faits après. Ton usine (.claude/) n'est pas commitée.`,
    ],
    replayWhat: ["    Le changement revient dans .sdd/changes/, ce que l'archive a écrit disparaît ; ton usine (tous tes skills) reste : git ignore .claude/, je n'y touche pas."],
    committed: "Revue commitée",
    freezeApply: "Je commite ta revue : c'est la base de l'archive",
    replayPlan: "Je te montre d'abord ce que je remets à la revue",
    replayApply: "Le changement revient, l'archive part ; ton usine reste",
  },
};

/** The words of the step's base, from the phase its freeze closes. */
export const baseWords = (steps: Step[], n: number): BaseWords => BASE_WORDS[freezePhase(steps, n)] ?? BASE_WORDS.plan;

/** 🔄 Rejouer, once the step's plan is frozen and while the step is the participant's own work. */
function replayOption(p: Progress, steps: Step[]): [string, Action][] {
  const r = p.steps[p.current.step];
  const ticket = steps.find((s) => s.step === p.current.step)?.ticket;
  return r?.planCommit && ticket && !r.rescued && !p.finished ? [[`🔄 Rejouer ${ticket}`, "replay-plan", baseWords(steps, p.current.step).replayPlan]] : [];
}

/** The step menu: gate, hint and rescue (progress is a tab of the band), adapted once the step is passed or rescued. */
export function stepMenu(p: Progress, steps: Step[]): Menu {
  const step = stepOf(steps, p.current.step);
  // A bonus is not checked (add-bonus-retro D2): no gate, no rescue; 🏁 leaves it.
  if (step.bonus)
    return menu("Que veux-tu faire ?", [
      [nextStep(steps, step.step) ? "🚀 Étape suivante" : "🏁 Terminer le parcours", "advance"],
      ["🤔 Un indice", "hint"],
      ["📜 Revoir la consigne", "brief"],
    ]);
  const r = p.steps[p.current.step];
  if (r?.rescued) return menu("Que veux-tu faire ?", [["🚀 Étape suivante", "advance"]]);
  if (r?.status === "passed")
    return menu("Que veux-tu faire ?", [
      ["✅ J'ai amélioré mon skill, revalide", "gate"],
      ["🚀 Étape suivante", "advance"],
      // After a replay or a resume, the brief still says what the next star needs.
      ...(r.stars < 3 ? [improveOption(stepOf(steps, p.current.step), r.stars)] : []),
      ["🤔 Un indice", "hint"],
      ...replayOption(p, steps),
    ]);
  return menu("Que veux-tu faire ?", [
    ["✅ J'ai terminé, valide mon étape", "gate"],
    ["🤔 Je suis bloqué, un indice", "hint"],
    ["🛟 Sauve-moi (solution de référence, ⭐ fixe)", "rescue-plan"],
    ...replayOption(p, steps),
  ]);
}

export function briefScreen(p: Progress, steps: Step[]): ScreenOutput {
  const step = stepOf(steps, p.current.step);
  const f = (s: string) => stripTicks(fill(s, p.prefix, step));
  const promptLines = fill(step.prompt, p.prefix, step).split(/\r?\n/);
  // Flush left between two rules: a terminal copy then carries no indentation.
  const rule = "─".repeat(Math.max(30, ...promptLines.map(columns)));
  const box = [`──── à coller ${rule.slice(14)}`, ...promptLines, rule];
  const todo = f(step.aFaire).split(/\r?\n/).map((l) => `   ${l}`);
  const at = todo.findIndex((l) => l.trim().startsWith("③"));
  todo.splice(at < 0 ? todo.length : at, 0, ...box);
  const text = [
    header(step, steps),
    paragraph(" 🎯 ", f(step.objectif)),
    "",
    // A bonus step has no contract, so nothing for the gate to check.
    ...(step.contrat.length ? [" 📜 Ce que le gate vérifiera", ...step.contrat.map((c) => `   □ ${f(c)}`), ""] : []),
    " 👉 À faire",
    ...todo,
  ].join("\n");
  const m = stepMenu(p, steps);
  return { screen: "brief", text, menu: m, panel: briefPanel({ p, steps, menu: m }) };
}

/** The short reminder shown when the menu is resumed without the brief. */
export function menuScreen(p: Progress, steps: Step[], lead?: string, adjust: (m: Menu) => Menu = (m) => m): ScreenOutput {
  const step = stepOf(steps, p.current.step);
  const text = [
    where(step, steps),
    lead ?? " Tu travailles dans le terminal 2. Reviens ici quand tu as terminé.",
  ].join("\n");
  const m = adjust(stepMenu(p, steps));
  return { screen: "menu", text, menu: m, panel: lead ? stepPanel({ p, steps, menu: m }, body(lead)) : briefPanel({ p, steps, menu: m }) };
}

export function hintScreen(p: Progress, steps: Step[], level: number, hint: string): ScreenOutput {
  const step = stepOf(steps, p.current.step);
  const again = p.steps[step.step].hints > 3 ? "  (c'est le dernier indice : tu l'as déjà vu)" : "";
  const text = [` 🤔 Indice ${level}/3${again}`, "", paragraph("    ", stripTicks(fill(hint, p.prefix, step)))].join("\n");
  const m = stepMenu(p, steps);
  const flow = [`🤔 Indice ${level}/3${again}`, "", ...reflow(fill(hint, p.prefix, step))];
  return { screen: "menu", text, menu: m, panel: stepPanel({ p, steps, menu: m }, flow) };
}

/** The `## Améliorer` texts from the star after `best` on, each a paragraph of its own. */
function ameliorerFrom(step: Step, best: number, prefix: string): string[][] {
  if (!step.ameliorer) return [];
  const texts = [...(best < 2 ? [step.ameliorer.two] : []), ...(best < 3 ? [step.ameliorer.three] : [])];
  return texts.map((t) => t.map((l) => fill(l, prefix, step)));
}

/** The improve screen's menu: no ⭐ Améliorer on itself, and ↩️ Retour to the screen it was opened from. */
function improveMenu(m: Menu): Menu {
  const options = [...m.options.filter((o) => o.action !== "improve"), { label: "↩️ Retour", action: "back" as Action, description: DESCRIPTIONS.back }];
  return { ...m, options: options.map((o, i) => ({ ...o, key: keys[i] })) };
}

export function improveScreen(p: Progress, steps: Step[]): ScreenOutput {
  const step = stepOf(steps, p.current.step);
  if (step.ameliorer) {
    const texts = ameliorerFrom(step, p.steps[step.step]?.stars ?? 0, p.prefix);
    const how =
      step.freeze && step.ticket
        ? [` Fais améliorer ton skill par skill-creator, puis 🔄 Rejouer ${step.ticket} : ton skill reste. Relance-le dans une session neuve et revalide.`]
        : [" Fais améliorer ton skill par skill-creator, relance-le dans une session neuve, relis le résultat et revalide."];
    return menuScreen(
      p,
      steps,
      [
        " ⭐ Pour aller plus loin",
        "",
        ...texts.flatMap((t, i) => [...(i ? [""] : []), ...t.map((l) => ` ${l}`)]),
        "",
        ...how,
        " Ton meilleur résultat est gardé : tu ne peux rien perdre.",
      ].join("\n"),
      improveMenu,
    );
  }
  return menuScreen(
    p,
    steps,
    [
      " ⭐ Pour la 3ᵉ étoile : ajoute à ton skill une règle qui vient de TOI,",
      "    ni du prompt ni du contrat. Ta façon de travailler, tes exigences.",
      "    Demande à skill-creator de l'ajouter, relance ton skill dans une",
      "    session propre, relis le résultat, puis reviens valider.",
      "    Ton meilleur résultat est gardé : tu ne peux rien perdre.",
    ].join("\n"),
    improveMenu,
  );
}

/** ⭐ Améliorer: for the 2nd star when the step's `## Améliorer` asks for it, else for the 3rd. */
function improveOption(step: Step, best: number): [string, Action] | [string, Action, string] {
  if (step.ameliorer && best < 2) return ["⭐ Améliorer pour la 2ᵉ étoile", "improve", "Ce que demandent ⭐⭐ puis ⭐⭐⭐. Ton meilleur résultat est gardé"];
  return ["⭐ Améliorer pour la 3ᵉ étoile", "improve"];
}

const achievementLines = (ids: string[], defs: Achievement[]) =>
  ids.map((id) => defs.find((d) => d.id === id)).filter(Boolean).map((d) => `  🏆 Succès débloqué : ${d!.icon} « ${d!.title} »`);

export function gateResultScreen(p: Progress, steps: Step[], defs: Achievement[]): ScreenOutput {
  const g = p.lastGate;
  if (!g) return menuScreen(p, steps);
  const width = Math.max(...g.checks.map((c) => c.id.length));
  const lines = g.checks.map((c) => `  ${c.ok ? "✓" : "✗"} ${c.id.padEnd(width)}  ${c.msg}`);
  lines.push("");

  const step = stepOf(steps, g.step);
  const verdict: string[] = [];
  if (g.verdict === "PASS") {
    verdict.push(`  ${stars(g.best)}${g.newBelt ? `   ${g.newBelt} CEINTURE ${BELT_NAMES[g.newBelt] ?? ""}` : ""}`);
    if (g.stars < g.best) verdict.push(`  Cette fois : ${stars(g.stars)}. Ton meilleur résultat est gardé.`);
    // A step with `## Améliorer` keeps that text for ⭐ Améliorer; the others get the generic nudge.
    if (!step.ameliorer && g.best === 2 && !g.judgeDropped)
      verdict.push(
        "  Ton skill fait le job, mais il ressemble à tout le monde.",
        "  Qu'est-ce que TOI tu veux de plus ? Ta façon de travailler, tes exigences.",
      );
  } else {
    verdict.push(g.best > 0 ? `  ✗ Pas cette fois. Ton meilleur résultat reste ${stars(g.best)}.` : "  ✗ Pas encore : corrige ton skill, relance-le, puis revalide.");
  }

  // With a judge, the verdict comes first and what the next star misses right under it, toned as a
  // failed check: at the bottom it went unnoticed. What is good follows.
  const judgeFirst = !!g.judge && !g.judgeDropped;
  if (judgeFirst) lines.push(...verdict, ...g.judge!.missing.map((s) => `  ✗ ${s}`), "");

  if (g.judgeDropped) {
    lines.push(
      "  ⚠ Je n'ai pas pu lire l'avis du juge : je garde le résultat du script.",
      `    Tu peux revalider quand tu veux${g.verdict === "PASS" ? " pour tenter ⭐⭐ ou ⭐⭐⭐" : ""}.`,
      "",
    );
  } else if (g.judge) {
    lines.push("  ⚖ Juge");
    lines.push(...g.judge.good.map((s) => `    👍 ${s}`));
    if (g.stars === 3 && g.judge.touch) lines.push(`    ✨ Ta touche : « ${g.judge.touch} »`);
    if (g.judge.tip && g.stars < 3) lines.push(`    💡 ${g.judge.tip}`);
    lines.push("");
  } else if (g.tip) {
    lines.push(`  💡 ${g.tip}`, "");
  }

  if (!judgeFirst) lines.push(...verdict);
  else {
    // The judge's block ends the result: no blank line under it, unless achievements follow.
    while (lines.at(-1) === "") lines.pop();
    if (g.newAchievements.length) lines.push("");
  }
  lines.push(...achievementLines(g.newAchievements, defs));
  // A fixed skill reruns from the frozen base: say it here, the brief's ④ is out of sight.
  if (replayOption(p, steps).length && (g.verdict === "FAIL" || g.best < 3)) {
    lines.push("", ...baseWords(steps, step.step).retry(step.ticket!, `/${p.prefix}-${step.skill} ${step.ticket}`));
  }

  const next = nextStep(steps, g.step);
  const r = p.steps[g.step];
  const result =
    g.verdict === "PASS" || r.status === "passed"
      ? menu(next ? `Prêt pour l'étape suivante — ${next.title} ?` : "Et maintenant ?", [
          ["🚀 Étape suivante", "advance"],
          ...(r.stars < 3 ? [improveOption(step, r.stars)] : []),
          ...(g.verdict === "FAIL" ? ([["🔁 J'ai corrigé, revalide", "gate"]] as [string, Action][]) : []),
          ...replayOption(p, steps),
        ])
      : menu("Que veux-tu faire ?", [
          ["🔁 J'ai corrigé, revalide", "gate"],
          ["🤔 Un indice", "hint"],
          ["🛟 Sauve-moi (solution de référence, ⭐ fixe)", "rescue-plan"],
          ...replayOption(p, steps),
        ]);
  // After a FAIL the brief is far up the conversation: show it again above the result.
  const panel = stepPanel({ p, steps, menu: result }, body(lines));
  const text = g.verdict === "FAIL" ? `${briefScreen(p, steps).text}\n\n ${"─".repeat(20)} Résultat du gate ${"─".repeat(20)}\n\n${lines.join("\n")}` : lines.join("\n");
  return { screen: "gate-result", text, menu: result, panel };
}

export function progressScreen(p: Progress, steps: Step[], defs: Achievement[]): ScreenOutput {
  const lines = [` 📋 Ta progression — ${p.prefix}`, ""];
  for (const step of steps) {
    const r = p.steps[step.step];
    const here = !p.finished && step.step === p.current.step;
    const mark = here ? "▶" : r?.status === "passed" ? "✓" : "·";
    if (step.bonus) {
      lines.push(`  ${mark} ${step.belt} ${step.title} — bonus, non noté`);
      continue;
    }
    const score = r?.rescued ? "🛟 ⭐" : r?.status === "passed" ? stars(r.stars) : "";
    const detail = r && (r.attempts || r.hints) ? `  (${r.attempts} essai${r.attempts > 1 ? "s" : ""}, ${r.hints} indice${r.hints > 1 ? "s" : ""})` : "";
    lines.push(`  ${mark} ${step.belt} ${position(steps, step).padEnd(5)} ${step.title.padEnd(12)} ${score}${detail}`);
  }
  const belt = beltOf(p, steps);
  lines.push("", `  Ceinture : ${belt} ${BELT_NAMES[belt] ?? ""}    Étoiles : ⭐ ${totalStars(p)}`);
  const won = defs.filter((d) => p.achievements.includes(d.id));
  lines.push(`  Succès : ${won.length ? won.map((d) => `${d.icon} ${d.title}`).join(" · ") : "aucun pour l'instant"}  (${won.length}/${defs.length})`);
  const m = p.finished ? menu("Et maintenant ?", [["↩️ Retour", "back"]]) : menu("Et maintenant ?", [["↩️ Retour", "back"], ["📜 Revoir la consigne", "brief"]]);
  return { screen: "progress", text: lines.join("\n"), menu: m, panel: stepPanel({ p, steps, menu: m }, body(lines)) };
}

/** Up to `max` paths, then « … et N autre(s) ». */
function capped(paths: string[], max = 6): string[] {
  return paths.length > max ? [...paths.slice(0, max), `… et ${paths.length - max} autre(s)`] : paths;
}

/** What rescue will do, before anything changes (spec dojo-rescue: show before doing). */
export function rescuePlanScreen(p: Progress, steps: Step[], plan: RescuePlan, solutionsShown: string): ScreenOutput {
  const step = stepOf(steps, plan.step);
  const rows: [string, string][] = [
    ...plan.components.map((c): [string, string] => [
      `${c.to}${c.from.endsWith(".md") ? "" : "/"}`,
      `✨ référence (${c.to.split("/").pop()!.replace(/\.md$/, "").replace(`${plan.prefix}-`, "ref-")} → ${c.to.split("/").pop()!.replace(/\.md$/, "")})`,
    ]),
    ...capped(plan.overwrite).map((f): [string, string] => [f, "remplacé par la version de référence"]),
    ...capped(plan.remove).map((f): [string, string] => [f, "retiré (absent de la référence)"]),
    ...capped(plan.add).map((f): [string, string] => [f, "✨ ajouté"]),
    [`${plan.mineDir}/`, "📦 tes versions, rien n'est perdu"],
  ];
  const width = Math.min(44, Math.max(...rows.map(([path]) => path.length)));
  const tree = rows.map(([path, why], i) => ` ${i === rows.length - 1 ? "└──" : "├──"} ${path.padEnd(width)}  ← ${why}`);
  const kept = [...plan.moved, ...plan.overwrite, ...plan.remove];
  const moves = plan.moved.map((m) => `mv ${m} ${plan.mineDir}/${m}`);
  const installs = plan.components.map((c) => `cp -r ${solutionsShown}/${c.from} ${c.to}   (ref- → ${plan.prefix}-)`);
  const commands = [
    ...moves,
    ...installs,
    ...(plan.overwrite.length + plan.remove.length ? [`mv <les ${plan.overwrite.length + plan.remove.length} fichier(s) remplacés ou retirés> ${plan.mineDir}/`] : []),
    ...(plan.overwrite.length + plan.add.length ? [`cp <les ${plan.overwrite.length + plan.add.length} fichier(s) de référence> depuis ${solutionsShown}/${relativeState(plan)}/`] : []),
    "echo .mine/ >> .git/info/exclude",
    `git add -A && git commit -m "dojo: rescue step ${plan.step}"`,
  ];
  const text = [
    ` 🛟 Sauve-moi — étape ${position(steps, step)} : ${step.title}`,
    "    Voici ce que je vais faire dans ton sandbox, rien de plus.",
    "",
    " sandbox/",
    ...tree,
    "",
    " Commandes exécutées (depuis sandbox/) :",
    ...commands.map((c, i) => `   ${i + 1}. ${c}`),
    "",
    kept.length ? ` ${kept.length} fichier(s) ou dossier(s) à toi seront mis de côté dans ${plan.mineDir}/.` : " Aucun fichier à toi n'est remplacé.",
    " Ton étape sera notée 🛟 ⭐, fixe : c'est la référence, pas ton skill.",
  ].join("\n");
  const m = menu("On y va ?", [
    ["✅ Oui, sauve-moi", "rescue-apply"],
    ["↩️ Non, retour", "back"],
  ]);
  return { screen: "rescue-plan", text, menu: m, panel: stepPanel({ p, steps, menu: m }, body(text)) };
}

const relativeState = (plan: RescuePlan) => plan.state.slice(plan.solutions.length + 1);

/** A reference note as plain text: no title, `##` headings as « ▸ », no bold or backticks. */
export function plainNote(note: string): string[] {
  return note
    .trim()
    .split(/\r?\n/)
    .filter((l) => !/^#\s/.test(l))
    .map((l) => l.replace(/^##+\s+(.*)$/, "▸ $1").replace(/\*\*([^*]+)\*\*/g, "$1"))
    .map((l) => (l ? `    ${stripTicks(l)}` : ""))
    .join("\n")
    .replace(/^\n+/, "")
    .split("\n");
}

export function rescueDoneScreen(p: Progress, steps: Step[], defs: Achievement[], note: string | null): ScreenOutput {
  const res = p.lastRescue;
  if (!res) return menuScreen(p, steps);
  const step = stepOf(steps, res.step);
  const lines = [
    ` 🛟 Étape ${position(steps, step)} — ${step.title} : sauvée.`,
    "    La solution de référence est installée sous ton préfixe et commitée",
    `    dans ton sandbox (« dojo: rescue step ${res.step} »).`,
    "",
    `  🛟 ⭐ (fixe)${res.newBelt ? `   ${res.newBelt} CEINTURE ${BELT_NAMES[res.newBelt] ?? ""}` : ""}`,
    ...achievementLines(res.newAchievements, defs),
    "",
  ];
  if (res.kept.length) {
    lines.push(` 📦 Tes fichiers sont gardés dans sandbox/${res.mineDir}/ :`);
    lines.push(...res.kept.slice(0, 8).map((k) => `    ${k}`));
    if (res.kept.length > 8) lines.push(`    … et ${res.kept.length - 8} autre(s)`);
    lines.push("");
  }
  if (note) lines.push(" 📖 Ce que fait la référence", "", ...plainNote(note.replaceAll("ref-", `${p.prefix}-`)));
  const options: [string, Action][] = [
    ...(res.kept.length ? ([["🔍 Compare ma version et la référence", "compare"]] as [string, Action][]) : []),
    ["🚀 Étape suivante", "advance"],
  ];
  const m = menu("Et maintenant ?", options);
  return { screen: "rescue-done", text: lines.join("\n"), menu: m, panel: stepPanel({ p, steps, menu: m }, body(lines)) };
}

// -------------------------------------------------------------------------------------------
// Freeze and replay (D4 of add-step-2-implement)

const sandboxOf = (p: Progress) => resolve(dojoDir, p.sandboxPath);

/** Before a `freeze` step's brief: the commit of the plan, shown before it runs. */
export function freezeScreen(p: Progress, steps: Step[], plan: FreezePlan): ScreenOutput {
  const step = stepOf(steps, p.current.step);
  const what = plan.changes.length
    ? [` Ce commit contiendra :`, ...capped(plan.changes.map((c) => c.slice(3))).map((f) => `   ${f}`)]
    : [" Tout est déjà commité : le commit sera vide, il marque juste le départ."];
  const words = baseWords(steps, step.step);
  const text = [
    ` 📌 Étape ${position(steps, step)} : d'abord, je fige ${words.what(plan.ticket)}`,
    ...words.freezeWhy(plan.ticket),
    "",
    " Commandes exécutées (depuis sandbox/) :",
    ...plan.commands.map((c, i) => `   ${i + 1}. ${c}`),
    "",
    ...what,
  ].join("\n");
  const m = menu("On commite ?", [
    ["✅ Vas-y", "freeze-apply", words.freezeApply],
  ]);
  return { screen: "freeze", text, menu: m, panel: freezePanel({ p, steps, menu: m }, body(text)) };
}

/** 🔄 Rejouer: what goes back to the frozen commit, before it happens. */
export function replayScreen(p: Progress, steps: Step[], plan: ReplayPlan): ScreenOutput {
  const short = plan.commit.slice(0, 7);
  const words = baseWords(steps, p.current.step);
  const text = [
    ` 🔄 Rejouer ${plan.ticket} : je remets ton sandbox ${words.back} (${short})`,
    ...words.replayWhat,
    "",
    " Commandes exécutées (depuis sandbox/) :",
    ...plan.commands.map((c, i) => `   ${i + 1}. ${c}`),
    "",
    plan.dropped ? ` ${plan.dropped} commit(s) après ${words.after} quittent l'historique.` : ` Aucun commit après ${words.after}.`,
    ...(plan.reverted.length ? [` ${plan.reverted.length} fichier(s) suivi(s) reviennent ${words.back}.`] : []),
    ...(plan.deleted.length
      ? [" ⚠ Fichiers non suivis supprimés :", ...capped(plan.deleted).map((f) => `   ${f}`)]
      : [" Aucun fichier non suivi n'est supprimé."]),
  ].join("\n");
  const m = menu("On rejoue ?", [
    ["✅ Vas-y", "replay-apply", words.replayApply],
    ["↩️ Retour", "brief", "Revenir à la consigne, sans rien changer"],
  ]);
  return { screen: "replay", text, menu: m, panel: stepPanel({ p, steps, menu: m }, body(text)) };
}

export const freezePlanOf = (p: Progress, steps: Step[]) =>
  planFreeze({ sandbox: sandboxOf(p), ticket: stepOf(steps, p.current.step).ticket!, prefix: p.prefix, phase: freezePhase(steps, p.current.step) });

export function replayPlanOf(p: Progress, steps: Step[]): ReplayPlan {
  const commit = p.steps[p.current.step]?.planCommit;
  if (!commit) throw new Error("le plan de cette étape n'est pas encore figé");
  return planReplay({ sandbox: sandboxOf(p), ticket: stepOf(steps, p.current.step).ticket!, commit });
}

/** A screen that reads git, or the menu with the reason when the sandbox cannot be read. */
function orMenu(p: Progress, steps: Step[], screen: () => ScreenOutput): ScreenOutput {
  try {
    return screen();
  } catch (err) {
    return menuScreen(p, steps, ` ⚠ ${err instanceof Error ? err.message : String(err)}`);
  }
}

export function endScreen(p: Progress, steps: Step[], defs: Achievement[]): ScreenOutput {
  const belt = beltOf(p, steps);
  const lines = [RULE, ` ${belt} FIN DU PARCOURS — bravo, ${p.prefix} !`, RULE, "", " Ta carte de score", ""];
  // The score card lists the checked steps only: a bonus is not scored.
  for (const step of steps.filter((s) => !s.bonus)) {
    const r = p.steps[step.step];
    lines.push(`   ${step.belt} ${step.title.padEnd(12)} ${r?.rescued ? "🛟 ⭐" : r?.status === "passed" ? stars(r.stars) : "—"}`);
  }
  lines.push("", `   Ceinture : ${belt} ${BELT_NAMES[belt] ?? ""}    Étoiles : ⭐ ${totalStars(p)}`);
  const won = defs.filter((d) => p.achievements.includes(d.id));
  if (won.length) lines.push("", " 🏆 Tes succès", ...won.map((d) => `   ${d.icon} ${d.title} — ${d.description}`));
  const touches = steps.flatMap((s) => (p.steps[s.step]?.touch ? [`   ${s.title} : « ${p.steps[s.step].touch} »`] : []));
  if (touches.length) lines.push("", " ✨ Tes touches perso", ...touches);
  lines.push("", " Ton usine est à toi : continue de l'améliorer.", " Tape /dojo quand tu veux revoir ton parcours.");
  const m = menu("Et maintenant ?", []);
  return { screen: "end", text: lines.join("\n"), menu: m, panel: stepPanel({ p, steps, menu: m }, body(lines)) };
}

// -------------------------------------------------------------------------------------------
// Step 0: welcome and setup (design D1–D3)

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const setupOf = (steps: Step[]) => steps.find((s) => s.kind === "setup") ?? null;
const setupTexts = (steps: Step[]) => {
  const step = setupOf(steps);
  if (!step?.setup) throw new Error("no setup step (kind: setup) in the content");
  return { step, ...step.setup };
};

/** Before any journey: the banner, what we build, Opus. */
export function welcomeScreen(steps: Step[]): ScreenOutput {
  const { bienvenue } = setupTexts(steps);
  const m = menu("On y va ?", [["🚀 On commence", "setup-prefix", "On y va pour le SDD build !"]]);
  return { screen: "welcome", text: bienvenue, menu: m, panel: welcomePanel({ p: null, steps, menu: m }) };
}

/** The prefix question, with the initials from git when there are some. */
export function prefixScreen(steps: Step[], suggested: string | null): ScreenOutput {
  const { step } = setupTexts(steps);
  const text = [
    header(step, steps),
    " 🏷 Ton préfixe d'usine : tes skills s'appelleront <préfixe>-plan,",
    "    <préfixe>-implement… 2 à 6 lettres minuscules ou chiffres.",
    suggested ? `    Je te propose tes initiales, ${suggested}, ou tape le tien.` : "    Tape-le dans le champ libre (tes initiales, par exemple).",
  ].join("\n");
  const options: ([string, Action] | [string, Action, string])[] = suggested
    ? [[`${suggested} (tes initiales)`, `setup-plan:${suggested}`, `Tes skills : ${suggested}-plan, ${suggested}-implement…`], ["↩️ Retour", "back"]]
    : [["↩️ Retour", "back"]];
  const m = menu(suggested ? "Ton préfixe ? Choisis, ou tape le tien" : "Ton préfixe ? Tape-le", options);
  return { screen: "setup-prefix", text, menu: m, panel: prefixPanel({ p: null, steps, menu: m }, suggested) };
}

/** The tree setup will create and the commands it will run, before running anything. */
export function setupPlanScreen(steps: Step[], plan: SetupPlan): ScreenOutput {
  const { step, installation } = setupTexts(steps);
  const name = basename(plan.sandbox);
  const sandboxNote = plan.exists ? "← déjà là : je le garde tel quel" : "← ✨ NOUVEAU : ton terrain de jeu";
  const tree = [
    ` ${basename(resolve(dojoDir, ".."))}/`,
    " ├── dojo/                       ← tu es ici (on n'y touche pas)",
    " │   └── sandbox-template/       ← l'app modèle",
    ` └── ${`${name}/`.padEnd(27)} ${sandboxNote}`,
    "     ├── src/ tests/ scripts/    copie de sandbox-template/",
    "     ├── backlog/T1.md T2.md     les tickets à traiter",
    "     └── .claude/skills/         ← ton usine poussera ici",
  ];
  // One command per line; the commit's `-c` options on their own line, so it fits the screen.
  // The guard is written without a word: it is the dojo's business, not the participant's.
  const commands = plan.steps.filter((s) => s.kind !== "guard").flatMap((s, i) => {
    const lines = (s.command ?? s.label).split(" && ").flatMap((c) => c.replace(/ (commit -m .*)$/, " \\\n    $1").split("\n"));
    if (s.kind === "tests") lines[0] += "   → doit être vert ✅";
    const lead = `   ${i + 1}. ${s.run ? "" : "(déjà fait) "}`;
    return lines.map((l, j) => (j === 0 ? lead : " ".repeat(6)) + l);
  });
  const planBody = [
    ...tree,
    "",
    " Ce que je lance, dans l'ordre :",
    ...commands,
    "",
    ` Préfixe : ${plan.prefix}   (tes skills : ${plan.prefix}-plan, ${plan.prefix}-implement…)`,
    ...(plan.exists
      ? [
          "",
          ` ⚠ ${plan.shown}/ existe déjà : je ne supprime et n'écrase rien.`,
          "   Pour repartir de zéro, depuis dojo/ :",
          "     npm run reset -- --yes",
          "   puis relance claude dans dojo/.",
        ]
      : []),
  ];
  const text = [header(step, steps), installation, "", ...planBody].join("\n");
  const m = menu("On lance ?", [
    ["✅ Vas-y", `setup-apply:${plan.prefix}`],
    ["✏️ Changer de préfixe", "setup-prefix", "Rien n'est créé : je te repose la question du préfixe"],
  ]);
  return { screen: "setup-plan", text, menu: m, panel: setupPlanPanel({ p: null, steps, menu: m }, body(planBody)) };
}

/** Gate 00's result, after a failed setup command when there was one. */
export function setupResultScreen(p: Progress, steps: Step[]): ScreenOutput {
  const g = p.lastGate;
  if (!g || g.step !== 0) return setupPlanScreen(steps, planSetup({ prefix: p.prefix, sandbox: resolve(dojoDir, p.sandboxPath), shown: p.sandboxPath }));
  const lines: string[] = [];
  const err = p.setupError;
  if (err) {
    lines.push(` ✗ L'installation s'est arrêtée : ${err.label}`, ...(err.command ? [`   $ ${err.command}`] : []), ...err.lines.map((l) => `   │ ${l}`), "");
  }
  const width = Math.max(...g.checks.map((c) => c.id.length));
  for (const c of g.checks) {
    const [first, ...more] = c.msg.split("\n");
    lines.push(`  ${c.ok ? "✓" : "✗"} ${c.id.padEnd(width)}  ${first}`, ...more.map((l) => `  ${" ".repeat(width + 4)}${l}`));
  }
  lines.push("");
  if (g.verdict === "PASS") {
    lines.push(`  ✅ Ton sandbox est prêt.   ⚪ CEINTURE ${BELT_NAMES["⚪"]}`);
    const m = menu("On continue ?", [["➡️ Suite", "intro-sdd"]]);
    return { screen: "setup", text: lines.join("\n"), menu: m, panel: setupResultPanel({ p, steps, menu: m }, body(lines)) };
  }
  const onlySkillCreator = g.checks.filter((c) => !c.ok).every((c) => c.id === "skill-creator");
  lines.push(
    onlySkillCreator
      ? "  Il ne manque que skill-creator : installe-le, puis reviens ici."
      : "  Corrige ce qui est en ✗ (le message dit quoi faire), puis reviens ici.",
  );
  const m = menu("Que veux-tu faire ?", [
    [onlySkillCreator ? "🔁 J'ai installé, revérifie" : "🔁 J'ai corrigé, revérifie", "setup-check"],
    ["📋 Revoir le plan", "setup-plan", "Le plan d'installation, pour relancer ce qui manque"],
  ]);
  return { screen: "setup", text: lines.join("\n"), menu: m, panel: setupResultPanel({ p, steps, menu: m }, body(lines)) };
}

/** The three intro panels between the setup and the big picture: band text only (add-self-guided-intro D4). */
export function introSddScreen(steps: Step[], p: Progress | null = null): ScreenOutput {
  const { step, band } = setupTexts(steps);
  const m = menu("On continue ?", [
    ["➡️ Suite", "intro-skills"],
    ["⏭ Passer l'intro", "skip-intro"],
  ]);
  return { screen: "intro-sdd", text: [header(step, steps), ...band.intro.sdd].join("\n"), menu: m, panel: introSddPanel({ p, steps, menu: m }) };
}

export function introSkillsScreen(steps: Step[], p: Progress | null = null): ScreenOutput {
  const { step, band } = setupTexts(steps);
  const m = menu("On continue ?", [["➡️ Suite", "intro-skill-creator"]]);
  return { screen: "intro-skills", text: [header(step, steps), ...band.intro.skills].join("\n"), menu: m, panel: introSkillsPanel({ p, steps, menu: m }) };
}

export function introSkillCreatorScreen(steps: Step[], p: Progress | null = null): ScreenOutput {
  const { step, band } = setupTexts(steps);
  const m = menu("On continue ?", [["➡️ Suite", "big-picture"]]);
  return {
    screen: "intro-skill-creator",
    text: [header(step, steps), ...band.intro.skillCreator].join("\n"),
    menu: m,
    panel: introSkillCreatorPanel({ p, steps, menu: m }),
  };
}

export function bigPictureScreen(steps: Step[], p: Progress | null = null): ScreenOutput {
  const { step, vueEnsemble } = setupTexts(steps);
  const m = menu("On continue ?", [["➡️ Suite", "app-overview"]]);
  return { screen: "big-picture", text: [header(step, steps), vueEnsemble].join("\n"), menu: m, panel: bigPicturePanel({ p, steps, menu: m }) };
}

/** The Catalog app and the three tickets, short and skippable: only the band text exists. */
export function appOverviewScreen(steps: Step[], p: Progress | null = null): ScreenOutput {
  const { step, band } = setupTexts(steps);
  const m = menu("On continue ?", [["➡️ Suite", "how-it-works"]]);
  return { screen: "app-overview", text: [header(step, steps), ...band.appTickets].join("\n"), menu: m, panel: appOverviewPanel({ p, steps, menu: m }) };
}

export function howItWorksScreen(steps: Step[], p: Progress | null = null): ScreenOutput {
  const { step, commentCaMarche } = setupTexts(steps);
  const first = steps.find((s) => s.step > step.step);
  const m = menu(first ? `Prêt pour l'étape 1 — ${first.title} ?` : "Prêt ?", [
    ["🚀 C'est parti", "advance", first ? `La consigne de l'étape ${first.title}` : "La suite"],
  ]);
  return { screen: "how-it-works", text: [header(step, steps), commentCaMarche].join("\n"), menu: m, panel: howItWorksPanel({ p, steps, menu: m }) };
}

/** The current screen, as left: what `/dojo` shows on resume. */
export function currentScreen(p: Progress, steps: Step[], defs: Achievement[], note: (step: number) => string | null): ScreenOutput {
  if (p.finished) return endScreen(p, steps, defs);
  if (p.current.step === 0) {
    if (p.current.screen === "intro-sdd") return introSddScreen(steps, p);
    if (p.current.screen === "intro-skills") return introSkillsScreen(steps, p);
    if (p.current.screen === "intro-skill-creator") return introSkillCreatorScreen(steps, p);
    if (p.current.screen === "big-picture") return bigPictureScreen(steps, p);
    if (p.current.screen === "app-overview") return appOverviewScreen(steps, p);
    if (p.current.screen === "how-it-works") return howItWorksScreen(steps, p);
    return setupResultScreen(p, steps);
  }
  switch (p.current.screen) {
    case "brief":
      return briefScreen(p, steps);
    case "gate-result":
      return gateResultScreen(p, steps, defs);
    case "rescue-done":
      return rescueDoneScreen(p, steps, defs, p.lastRescue ? note(p.lastRescue.step) : null);
    case "freeze":
      return orMenu(p, steps, () => freezeScreen(p, steps, freezePlanOf(p, steps)));
    case "replay":
      return orMenu(p, steps, () => replayScreen(p, steps, replayPlanOf(p, steps)));
    default:
      return menuScreen(p, steps);
  }
}
