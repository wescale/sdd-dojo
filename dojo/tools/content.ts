// Step files and rubrics (design D2): parsed and validated, so a malformed file fails loudly
// instead of rendering half a screen.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parseFrontmatter, section } from "../gates/lib/parsers";
import { contentDir } from "../gates/run";

/** The band's short texts of the setup step (`## Bandeau`), one entry per line. */
/** The three intro panels after the setup (add-self-guided-intro D4): band text only. */
export type SetupIntro = { sdd: string[]; skills: string[]; skillCreator: string[] };
export type SetupBand = { bienvenue: string[]; vueEnsemble: string[]; commentCaMarche: string[]; appTickets: string[]; intro: SetupIntro };
export type SetupTexts = { bienvenue: string; installation: string; vueEnsemble: string; commentCaMarche: string; band: SetupBand };
/** The band's short texts of a phase step (`## Bandeau`): the ①–⑤ lines, the goal, the contract. */
export type PhaseBand = { flow: string[]; goal: string; contract: string[] };
/** What the next stars need (`## Améliorer`), shown only after a PASS: one entry per line. */
export type Ameliorer = { two: string[]; three: string[] };

export type Step = {
  step: number;
  /** A phase step builds a skill; the setup step (0) installs the sandbox and has its own sections. */
  kind: "phase" | "setup";
  title: string;
  belt: string;
  minutes: number;
  ticket: string | null;
  /** The skill's role: the participant builds `<prefix>-<skill>`. */
  skill: string | null;
  /** A bonus step is not counted in « étape N/M », nor checked: it may have no Contrat. */
  bonus: boolean;
  /** The dojo commits the sandbox (`dojo: <skill of the step before> <ticket>`) before showing the brief. */
  freeze: boolean;
  objectif: string;
  contrat: string[];
  prompt: string;
  aFaire: string;
  hints: [string, string, string];
  /** The setup step's texts; null for a phase step, whose own fields are then empty. */
  setup: SetupTexts | null;
  /** The band's short texts of a phase step; null for the setup step (see `setup.band`). */
  band: PhaseBand | null;
  /** The optional `## Améliorer` texts of a phase step. */
  ameliorer: Ameliorer | null;
  file: string;
};

/**
 * The phase a `freeze` step's commit closes: the skill of the nearest phase step before it
 * (`plan` for step 2, `implement` for step 3).
 */
export function freezePhase(steps: Step[], n: number): string {
  const before = steps.filter((s) => s.step < n && s.kind === "phase" && s.skill).sort((a, b) => b.step - a.step)[0];
  return before?.skill ?? "plan";
}

export type Rubric = { qualite: string; touche: string; file: string };

export class ContentError extends Error {}

const SECTIONS = ["Objectif", "Contrat", "Prompt", "À faire", "Indices"] as const;
const SETUP_SECTIONS = ["Bienvenue", "Installation", "Vue d'ensemble", "Comment ça marche"] as const;

/** The `### <title>` subsections of a section, each as its lines without blank edges. */
function subsections(text: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const part of text.split(/^###\s+/m).slice(1)) {
    const [title, ...lines] = part.split(/\r?\n/).map((l) => l.trimEnd());
    while (lines.length && !lines[0]) lines.shift();
    while (lines.length && !lines[lines.length - 1]) lines.pop();
    out.set(title.trim(), lines);
  }
  return out;
}

/** Reads `## Bandeau`'s subsections, noting every missing or empty one. */
function bandeau(body: string, titles: string[], problems: string[]): string[][] {
  const text = section(body, "Bandeau");
  if (text === null) {
    problems.push("missing section ## Bandeau");
    return titles.map(() => []);
  }
  const parts = subsections(text);
  return titles.map((t) => {
    const lines = parts.get(t);
    if (!lines?.length) problems.push(`## Bandeau has no ### ${t}`);
    return lines ?? [];
  });
}

/**
 * Parses one step file, or throws a ContentError naming the file and every problem found. The
 * runtime placeholders are filled first, so every screen and panel reads the mode's text.
 */
export function parseStep(raw: string, file: string, runtime: Runtime = "host"): Step {
  const text = fillRuntime(raw, runtime);
  const problems: string[] = [];
  const fm = parseFrontmatter(text);
  const data = fm?.data ?? {};
  if (!fm) problems.push("no frontmatter");
  for (const key of ["step", "title", "belt", "minutes"]) if (fm && !data[key]) problems.push(`frontmatter: missing ${key}`);
  const step = Number(data.step);
  if (data.step && !Number.isInteger(step)) problems.push(`frontmatter: step "${data.step}" is not a number`);
  const prefix = /^(\d+)-/.exec(basename(file))?.[1];
  if (prefix === undefined || Number(prefix) !== step) problems.push(`file name should start with ${String(step).padStart(2, "0")}-`);

  const kind = data.kind || "phase";
  if (kind !== "phase" && kind !== "setup") problems.push(`frontmatter: kind "${kind}" is neither phase nor setup`);
  if (data.freeze && data.freeze !== "true" && data.freeze !== "false") problems.push(`frontmatter: freeze "${data.freeze}" is neither true nor false`);
  if (data.freeze === "true" && !data.ticket) problems.push("frontmatter: freeze needs a ticket");

  const body = fm?.body ?? text;
  // Setup texts are laid out by hand: only their blank edge lines are dropped, not the indent.
  const get = (title: string) => {
    const s = section(body, title);
    if (s === null || !s.trim()) problems.push(`missing section ## ${title}`);
    return (kind === "setup" ? s?.replace(/^(?:[ \t]*\r?\n)+/, "").trimEnd() : s?.trim()) ?? "";
  };
  const head = {
    step,
    title: data.title,
    belt: data.belt,
    minutes: Number(data.minutes),
    ticket: data.ticket || null,
    skill: data.skill || null,
    bonus: data.bonus === "true",
    freeze: data.freeze === "true",
    file,
  };

  if (kind === "setup") {
    const [bienvenue, installation, vueEnsemble, commentCaMarche] = SETUP_SECTIONS.map(get);
    const [bandWelcome, bandPicture, bandHow, bandApp, introSdd, introSkills, introSkillCreator] = bandeau(
      body,
      ["Bienvenue", "Vue d'ensemble", "Comment ça marche", "L'app et les tickets", "Pourquoi le SDD", "Tes skills", "skill-creator"],
      problems,
    );
    if (problems.length) throw new ContentError(`${file}: ${problems.join("; ")}`);
    return {
      ...head,
      kind,
      objectif: "",
      contrat: [],
      prompt: "",
      aFaire: "",
      hints: ["", "", ""],
      setup: { bienvenue, installation, vueEnsemble, commentCaMarche, band: { bienvenue: bandWelcome, vueEnsemble: bandPicture, commentCaMarche: bandHow, appTickets: bandApp, intro: { sdd: introSdd, skills: introSkills, skillCreator: introSkillCreator } } },
      band: null,
      ameliorer: null,
    };
  }

  // A bonus step is not checked: its `## Contrat` may be left out (D2).
  const bonus = head.bonus;
  const [objectif, contratText, promptText, aFaire, indices] = SECTIONS.map((t) =>
    t === "Contrat" && bonus && section(body, t) === null ? "" : get(t),
  );

  const contrat = contratText
    .split(/\r?\n/)
    .filter((l) => /^-\s+\S/.test(l))
    .map((l) => l.replace(/^-\s+/, "").trim());
  if (contratText && !contrat.length) problems.push("## Contrat has no `- ` line");

  const fence = /```[\w-]*\r?\n([\s\S]*?)\r?\n```/.exec(promptText);
  if (promptText && !fence) problems.push("## Prompt has no fenced block");

  const hints = indices
    .split(/^###\s+Indice\s+\d+\s*$/m)
    .slice(1)
    .map((h) => h.trim());
  if (indices && hints.length !== 3) problems.push(`## Indices has ${hints.length} ### Indice subsection(s), expected 3`);
  if (hints.some((h) => !h)) problems.push("## Indices has an empty hint");

  const [flow, brief] = bandeau(body, ["Déroulement", "Brief"], problems);
  const goal = brief.find((l) => l.trim() && !/^-\s/.test(l))?.trim() ?? "";
  const contract = brief.filter((l) => /^-\s+\S/.test(l)).map((l) => l.replace(/^-\s+/, "").trim());
  if (brief.length && (!goal || (!contract.length && !bonus))) problems.push("## Bandeau ### Brief needs a goal line and `- ` contract lines");

  const ameliorerText = section(body, "Améliorer");
  let ameliorer: Ameliorer | null = null;
  if (ameliorerText !== null) {
    const parts = subsections(ameliorerText);
    const [two, three] = ["⭐⭐", "⭐⭐⭐"].map((t) => {
      const lines = parts.get(t);
      if (!lines?.length) problems.push(`## Améliorer has no ### ${t}`);
      return lines ?? [];
    });
    ameliorer = { two, three };
  }

  if (problems.length) throw new ContentError(`${file}: ${problems.join("; ")}`);
  return {
    ...head,
    kind: "phase",
    objectif,
    contrat,
    prompt: fence![1],
    aFaire,
    hints: hints as Step["hints"],
    setup: null,
    band: { flow, goal, contract },
    ameliorer,
  };
}

export function parseRubric(text: string, file: string): Rubric {
  const qualite = section(text, "Qualité")?.trim();
  const touche = section(text, "Touche perso")?.trim();
  const missing = [!qualite && "## Qualité", !touche && "## Touche perso"].filter(Boolean);
  if (missing.length) throw new ContentError(`${file}: missing section ${missing.join(", ")}`);
  return { qualite: qualite!, touche: touche!, file };
}

/** Every step of a content root, in order, in the texts of the runtime (from `DOJO_RUNTIME`). */
export function loadSteps(root = ".", runtime: Runtime = runtimeFromEnv()): Step[] {
  const dir = join(contentDir(root), "steps");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => parseStep(readFileSync(join(dir, name), "utf8"), join(dir, name), runtime))
    .sort((a, b) => a.step - b.step);
}

export function loadRubric(step: number, root = "."): Rubric | null {
  const file = join(contentDir(root), "rubrics", `${String(step).padStart(2, "0")}.md`);
  return existsSync(file) ? parseRubric(readFileSync(file, "utf8"), file) : null;
}

/** Where the dojo runs: on the participant's machine, or in the container of the compose file. */
export type Runtime = "host" | "docker";

/** `docker` when the compose file says so (`DOJO_RUNTIME=docker`), `host` otherwise. */
export const runtimeFromEnv = (env: NodeJS.ProcessEnv = process.env): Runtime => (env.DOJO_RUNTIME === "docker" ? "docker" : "host");

/** The README's command that opens a terminal in the container. */
export const SHELL_COMMAND = "docker compose exec -u node dojo bash";

const RUNTIME_TEXT: Record<Runtime, { shell: string; line: string }> = {
  host: { shell: "", line: "" },
  docker: { shell: `\`${SHELL_COMMAND}\`, puis `, line: `🐳 Chaque terminal : \`${SHELL_COMMAND}\` depuis le dossier cloné` },
};

/**
 * Fills the runtime placeholders of a step file: `{shell}` (how to open a terminal, before a
 * command) and `{shell-line}` (the same, as a line of its own). A line that only held
 * placeholders resolving to nothing is dropped, so host mode reads as if they were not there.
 */
export function fillRuntime(text: string, runtime: Runtime): string {
  const { shell, line } = RUNTIME_TEXT[runtime];
  return text
    .split("\n")
    .flatMap((l) => {
      const out = l.replaceAll("{shell-line}", line).replaceAll("{shell}", shell);
      return out !== l && !out.trim() ? [] : [out];
    })
    .join("\n");
}

/** Fills `{prefix}` and `{ticket}`. */
export const fill = (text: string, prefix: string, step: Pick<Step, "ticket">) =>
  text.replaceAll("{prefix}", prefix).replaceAll("{ticket}", step.ticket ?? "<ticket>");

/** The steps counted in « étape N/M »: neither setup (0) nor a bonus. */
export const countedSteps = (steps: Step[]) => steps.filter((s) => s.step > 0 && !s.bonus);

/** « 1/5 » for a counted step, « bonus » otherwise. */
export function position(steps: Step[], step: Step): string {
  const counted = countedSteps(steps);
  const i = counted.findIndex((s) => s.step === step.step);
  return i < 0 ? (step.bonus ? "bonus" : String(step.step)) : `${i + 1}/${counted.length}`;
}
