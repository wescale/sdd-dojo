// Step files and rubrics (design D2): parsed and validated, so a malformed file fails loudly
// instead of rendering half a screen.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parseFrontmatter, section } from "../gates/lib/parsers";
import { contentDir } from "../gates/run";

export type Step = {
  step: number;
  title: string;
  belt: string;
  minutes: number;
  ticket: string | null;
  /** The skill's role: the participant builds `<prefix>-<skill>`. */
  skill: string | null;
  /** A bonus step is not counted in « étape N/M ». */
  bonus: boolean;
  objectif: string;
  contrat: string[];
  prompt: string;
  aFaire: string;
  hints: [string, string, string];
  file: string;
};

export type Rubric = { qualite: string; touche: string; file: string };

export class ContentError extends Error {}

const SECTIONS = ["Objectif", "Contrat", "Prompt", "À faire", "Indices"] as const;

/** Parses one step file, or throws a ContentError naming the file and every problem found. */
export function parseStep(text: string, file: string): Step {
  const problems: string[] = [];
  const fm = parseFrontmatter(text);
  const data = fm?.data ?? {};
  if (!fm) problems.push("no frontmatter");
  for (const key of ["step", "title", "belt", "minutes"]) if (fm && !data[key]) problems.push(`frontmatter: missing ${key}`);
  const step = Number(data.step);
  if (data.step && !Number.isInteger(step)) problems.push(`frontmatter: step "${data.step}" is not a number`);
  const prefix = /^(\d+)-/.exec(basename(file))?.[1];
  if (prefix === undefined || Number(prefix) !== step) problems.push(`file name should start with ${String(step).padStart(2, "0")}-`);

  const body = fm?.body ?? text;
  const get = (title: string) => {
    const s = section(body, title);
    if (s === null || !s.trim()) problems.push(`missing section ## ${title}`);
    return s?.trim() ?? "";
  };
  const [objectif, contratText, promptText, aFaire, indices] = SECTIONS.map(get);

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

  if (problems.length) throw new ContentError(`${file}: ${problems.join("; ")}`);
  return {
    step,
    title: data.title,
    belt: data.belt,
    minutes: Number(data.minutes),
    ticket: data.ticket || null,
    skill: data.skill || null,
    bonus: data.bonus === "true",
    objectif,
    contrat,
    prompt: fence![1],
    aFaire,
    hints: hints as Step["hints"],
    file,
  };
}

export function parseRubric(text: string, file: string): Rubric {
  const qualite = section(text, "Qualité")?.trim();
  const touche = section(text, "Touche perso")?.trim();
  const missing = [!qualite && "## Qualité", !touche && "## Touche perso"].filter(Boolean);
  if (missing.length) throw new ContentError(`${file}: missing section ${missing.join(", ")}`);
  return { qualite: qualite!, touche: touche!, file };
}

/** Every step of a content root, in order. */
export function loadSteps(root = "."): Step[] {
  const dir = join(contentDir(root), "steps");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => parseStep(readFileSync(join(dir, name), "utf8"), join(dir, name)))
    .sort((a, b) => a.step - b.step);
}

export function loadRubric(step: number, root = "."): Rubric | null {
  const file = join(contentDir(root), "rubrics", `${String(step).padStart(2, "0")}.md`);
  return existsSync(file) ? parseRubric(readFileSync(file, "utf8"), file) : null;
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
