// Every screen the conductor prints (design D1, §5.3): `{ text, menu }`, the same for everyone.
// `text` is printed verbatim in a code block, so layout is plain text: no markdown.
import { fill, position, type Step } from "./content";
import type { Progress } from "./progress";
import type { RescuePlan } from "./rescue";
import { BELT_NAMES, beltOf, totalStars, type Achievement } from "./scoring";

export type Action =
  | "gate"
  | "hint"
  | "rescue-plan"
  | "rescue-apply"
  | "progress"
  | "advance"
  | "improve"
  | "pause"
  | "back"
  | "brief"
  | "compare";
export type Option = { key: string; label: string; description: string; action: Action };
export type Menu = { question: string; options: Option[] };
export type ScreenOutput = { screen: string; text: string; menu: Menu | null };

const WIDTH = 63;
const RULE = "━".repeat(WIDTH);
const ASK = "(…ou pose-moi une question)";

/** Terminal columns: emoji and belts take two. */
const columns = (s: string) => [...s].reduce((n, ch) => n + ((ch.codePointAt(0) ?? 0) >= 0x1f000 || "⚪⚫⭐⏱".includes(ch) ? 2 : 1), 0);
const stripTicks = (s: string) => s.replace(/`([^`]+)`/g, "$1");
const stars = (n: number) => (n > 0 ? "⭐".repeat(n) : "0 ⭐");
const keys = "ABCD";

/** The line under each menu option. */
const DESCRIPTIONS: Record<Action, string> = {
  gate: "Le dojo vérifie ton sandbox, puis le juge note ton skill (≈ 1 min)",
  hint: "Le prochain des 3 indices. Un indice ne coûte aucune étoile",
  "rescue-plan": "Je te montre d'abord ce que je ferais, rien ne change sans ton accord",
  "rescue-apply": "J'installe la référence et je mets tes fichiers de côté dans .mine/",
  progress: "Tes étoiles, tes ceintures et tes succès",
  advance: "On passe à la suite. Le résultat de cette étape est alors figé",
  improve: "Vise ⭐⭐⭐ avec une règle à toi. Ton meilleur résultat est gardé",
  pause: "Tape /dojo quand tu veux reprendre",
  back: "Revenir où tu en étais",
  brief: "Réafficher la consigne de l'étape",
  compare: "Le tuteur t'explique ce que la référence fait autrement",
};

/** Exported for the conductor's context and the tests. */
export function menu(question: string, options: [string, Action][]): Menu {
  return {
    question: `${question}   ${ASK}`,
    options: options.map(([label, action], i) => ({ key: keys[i], label, description: DESCRIPTIONS[action], action })),
  };
}

const stepOf = (steps: Step[], n: number) => steps.find((s) => s.step === n)!;
const nextStep = (steps: Step[], n: number) => steps.find((s) => s.step > n) ?? null;

function header(step: Step, steps: Step[]): string {
  const left = ` ${step.belt} ÉTAPE ${position(steps, step)} — ${step.title.toUpperCase()}`;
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

/** The step menu: gate, hint, rescue and progress, adapted once the step is passed or rescued. */
export function stepMenu(p: Progress): Menu {
  const r = p.steps[p.current.step];
  if (r?.rescued) return menu("Que veux-tu faire ?", [["🚀 Étape suivante", "advance"], ["📋 Ma progression", "progress"], ["☕ Pause", "pause"]]);
  if (r?.status === "passed")
    return menu("Que veux-tu faire ?", [
      ["✅ J'ai amélioré mon skill, revalide", "gate"],
      ["🚀 Étape suivante", "advance"],
      ["🤔 Un indice", "hint"],
      ["📋 Ma progression", "progress"],
    ]);
  return menu("Que veux-tu faire ?", [
    ["✅ J'ai terminé, valide mon étape", "gate"],
    ["🤔 Je suis bloqué, un indice", "hint"],
    ["🛟 Sauve-moi (solution de référence, ⭐ fixe)", "rescue-plan"],
    ["📋 Ma progression", "progress"],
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
    " 📜 Ce que le gate vérifiera",
    ...step.contrat.map((c) => `   □ ${f(c)}`),
    "",
    " 👉 À faire",
    ...todo,
  ].join("\n");
  return { screen: "brief", text, menu: stepMenu(p) };
}

/** The short reminder shown when the menu is resumed without the brief. */
export function menuScreen(p: Progress, steps: Step[], lead?: string): ScreenOutput {
  const step = stepOf(steps, p.current.step);
  const text = [
    ` ${step.belt} ÉTAPE ${position(steps, step)} — ${step.title.toUpperCase()}`,
    lead ?? " Tu travailles dans le terminal 2. Reviens ici quand tu as terminé.\n (📋 Ma progression te permet aussi de revoir la consigne.)",
  ].join("\n");
  return { screen: "menu", text, menu: stepMenu(p) };
}

export function hintScreen(p: Progress, steps: Step[], level: number, hint: string): ScreenOutput {
  const step = stepOf(steps, p.current.step);
  const again = p.steps[step.step].hints > 3 ? "  (c'est le dernier indice : tu l'as déjà vu)" : "";
  const text = [` 🤔 Indice ${level}/3${again}`, "", paragraph("    ", stripTicks(fill(hint, p.prefix, step)))].join("\n");
  return { screen: "menu", text, menu: stepMenu(p) };
}

export function improveScreen(p: Progress, steps: Step[]): ScreenOutput {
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
  );
}

const achievementLines = (ids: string[], defs: Achievement[]) =>
  ids.map((id) => defs.find((d) => d.id === id)).filter(Boolean).map((d) => `  🏆 Succès débloqué : ${d!.icon} « ${d!.title} »`);

export function gateResultScreen(p: Progress, steps: Step[], defs: Achievement[]): ScreenOutput {
  const g = p.lastGate;
  if (!g) return menuScreen(p, steps);
  const width = Math.max(...g.checks.map((c) => c.id.length));
  const lines = g.checks.map((c) => `  ${c.ok ? "✓" : "✗"} ${c.id.padEnd(width)}  ${c.msg}`);
  lines.push("");

  if (g.judgeDropped) {
    lines.push(
      "  ⚠ Je n'ai pas pu lire l'avis du juge : je garde le résultat du script.",
      `    Tu peux revalider quand tu veux${g.verdict === "PASS" ? " pour tenter ⭐⭐ ou ⭐⭐⭐" : ""}.`,
      "",
    );
  } else if (g.judge) {
    lines.push("  ⚖ Juge");
    lines.push(...g.judge.good.map((s) => `    👍 ${s}`));
    lines.push(...g.judge.missing.map((s) => `    👎 ${s}`));
    if (g.stars === 3 && g.judge.touch) lines.push(`    ✨ Ta touche : « ${g.judge.touch} »`);
    if (g.judge.tip && g.stars < 3) lines.push(`    💡 ${g.judge.tip}`);
    lines.push("");
  } else if (g.tip) {
    lines.push(`  💡 ${g.tip}`, "");
  }

  if (g.verdict === "PASS") {
    lines.push(`  ${stars(g.best)}${g.newBelt ? `   ${g.newBelt} CEINTURE ${BELT_NAMES[g.newBelt] ?? ""}` : ""}`);
    if (g.stars < g.best) lines.push(`  Cette fois : ${stars(g.stars)}. Ton meilleur résultat est gardé.`);
    if (g.best === 2 && !g.judgeDropped)
      lines.push(
        "  Ton skill fait le job, mais il ressemble à tout le monde.",
        "  Qu'est-ce que TOI tu veux de plus ? Ta façon de travailler, tes exigences.",
      );
  } else {
    lines.push(g.best > 0 ? `  ✗ Pas cette fois. Ton meilleur résultat reste ${stars(g.best)}.` : "  ✗ Pas encore : corrige ton skill, relance-le, puis revalide.");
  }
  lines.push(...achievementLines(g.newAchievements, defs));

  const next = nextStep(steps, g.step);
  const r = p.steps[g.step];
  const result =
    g.verdict === "PASS" || r.status === "passed"
      ? menu(next ? `Prêt pour l'étape suivante — ${next.title} ?` : "Et maintenant ?", [
          ["🚀 Étape suivante", "advance"],
          ...(r.stars < 3 ? ([["⭐ Améliorer pour la 3ᵉ étoile", "improve"]] as [string, Action][]) : []),
          ...(g.verdict === "FAIL" ? ([["🔁 J'ai corrigé, revalide", "gate"]] as [string, Action][]) : []),
          ["☕ Pause", "pause"],
        ])
      : menu("Que veux-tu faire ?", [
          ["🔁 J'ai corrigé, revalide", "gate"],
          ["🤔 Un indice", "hint"],
          ["🛟 Sauve-moi (solution de référence, ⭐ fixe)", "rescue-plan"],
        ]);
  // After a FAIL the brief is far up the conversation: show it again above the result.
  const text = g.verdict === "FAIL" ? `${briefScreen(p, steps).text}\n\n ${"─".repeat(20)} Résultat du gate ${"─".repeat(20)}\n\n${lines.join("\n")}` : lines.join("\n");
  return { screen: "gate-result", text, menu: result };
}

export function progressScreen(p: Progress, steps: Step[], defs: Achievement[]): ScreenOutput {
  const lines = [` 📋 Ta progression — ${p.prefix}`, ""];
  for (const step of steps) {
    const r = p.steps[step.step];
    const here = !p.finished && step.step === p.current.step;
    const mark = here ? "▶" : r?.status === "passed" ? "✓" : "·";
    const score = r?.rescued ? "🛟 ⭐" : r?.status === "passed" ? stars(r.stars) : "";
    const detail = r && (r.attempts || r.hints) ? `  (${r.attempts} essai${r.attempts > 1 ? "s" : ""}, ${r.hints} indice${r.hints > 1 ? "s" : ""})` : "";
    lines.push(`  ${mark} ${step.belt} ${position(steps, step).padEnd(5)} ${step.title.padEnd(12)} ${score}${detail}`);
  }
  const belt = beltOf(p, steps);
  lines.push("", `  Ceinture : ${belt} ${BELT_NAMES[belt] ?? ""}    Étoiles : ⭐ ${totalStars(p)}`);
  const won = defs.filter((d) => p.achievements.includes(d.id));
  lines.push(`  Succès : ${won.length ? won.map((d) => `${d.icon} ${d.title}`).join(" · ") : "aucun pour l'instant"}  (${won.length}/${defs.length})`);
  return {
    screen: "progress",
    text: lines.join("\n"),
    menu: p.finished ? menu("Et maintenant ?", [["↩️ Retour", "back"], ["☕ Fermer", "pause"]]) : menu("Et maintenant ?", [["↩️ Retour", "back"], ["📜 Revoir la consigne", "brief"]]),
  };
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
  return {
    screen: "rescue-plan",
    text,
    menu: menu("On y va ?", [
      ["✅ Oui, sauve-moi", "rescue-apply"],
      ["↩️ Non, retour", "back"],
    ]),
  };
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
    ["📋 Ma progression", "progress"],
  ];
  return { screen: "rescue-done", text: lines.join("\n"), menu: menu("Et maintenant ?", options) };
}

export function endScreen(p: Progress, steps: Step[], defs: Achievement[]): ScreenOutput {
  const belt = beltOf(p, steps);
  const lines = [RULE, ` ${belt} FIN DU PARCOURS — bravo, ${p.prefix} !`, RULE, "", " Ta carte de score", ""];
  for (const step of steps) {
    const r = p.steps[step.step];
    lines.push(`   ${step.belt} ${step.title.padEnd(12)} ${r?.rescued ? "🛟 ⭐" : r?.status === "passed" ? stars(r.stars) : "—"}`);
  }
  lines.push("", `   Ceinture : ${belt} ${BELT_NAMES[belt] ?? ""}    Étoiles : ⭐ ${totalStars(p)}`);
  const won = defs.filter((d) => p.achievements.includes(d.id));
  if (won.length) lines.push("", " 🏆 Tes succès", ...won.map((d) => `   ${d.icon} ${d.title} — ${d.description}`));
  const touches = steps.flatMap((s) => (p.steps[s.step]?.touch ? [`   ${s.title} : « ${p.steps[s.step].touch} »`] : []));
  if (touches.length) lines.push("", " ✨ Tes touches perso", ...touches);
  lines.push("", " Ton usine est à toi : continue de l'améliorer.", " Tape /dojo quand tu veux revoir ton parcours.");
  return { screen: "end", text: lines.join("\n"), menu: menu("Et maintenant ?", [["📋 Mon parcours détaillé", "progress"], ["☕ Fermer", "pause"]]) };
}

/** The current screen, as left: what `/dojo` shows on resume. */
export function currentScreen(p: Progress, steps: Step[], defs: Achievement[], note: (step: number) => string | null): ScreenOutput {
  if (p.finished) return endScreen(p, steps, defs);
  switch (p.current.screen) {
    case "brief":
      return briefScreen(p, steps);
    case "gate-result":
      return gateResultScreen(p, steps, defs);
    case "rescue-done":
      return rescueDoneScreen(p, steps, defs, p.lastRescue ? note(p.lastRescue.step) : null);
    default:
      return menuScreen(p, steps);
  }
}
