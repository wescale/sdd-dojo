// The skill check every phase gate starts with: `.claude/skills/<p>-<phase>/SKILL.md` has a
// frontmatter with the expected name and a description.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseFrontmatter } from "./parsers";
import type { Check } from "./types";

export function skillCheck(sandbox: string, prefix: string, phase: string): Check {
  const name = `${prefix}-${phase}`;
  const skill = `.claude/skills/${name}/SKILL.md`;
  const fm = existsSync(join(sandbox, skill)) ? parseFrontmatter(readFileSync(join(sandbox, skill), "utf8"))?.data : undefined;
  const problem = !fm
    ? `${skill} est introuvable ou n'a pas de frontmatter`
    : fm.name !== name
      ? `le frontmatter dit name: ${fm.name || "(vide)"}, attendu ${name}`
      : !fm.description
        ? "le frontmatter n'a pas de description"
        : null;
  return { id: "skill", ok: !problem, msg: problem ?? `${skill} : name et description` };
}
