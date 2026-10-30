// Demo step gate: the `<p>-note` skill and the note it wrote for T1 (design D9).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseFrontmatter, section } from "../../../gates/lib/parsers";
import type { Check, GateContext } from "../../../gates/lib/types";

const TICKET = "T1";

export function gate({ sandbox, prefix }: GateContext): Check[] {
  const skill = `.claude/skills/${prefix}-note/SKILL.md`;
  const fm = existsSync(join(sandbox, skill)) ? parseFrontmatter(readFileSync(join(sandbox, skill), "utf8"))?.data : undefined;
  const skillProblem = !fm
    ? `${skill} est introuvable ou n'a pas de frontmatter`
    : fm.name !== `${prefix}-note`
      ? `le frontmatter dit name: ${fm.name ?? "(vide)"}, attendu ${prefix}-note`
      : !fm.description
        ? "le frontmatter n'a pas de description"
        : null;
  const checks: Check[] = [{ id: "skill", ok: !skillProblem, msg: skillProblem ?? `${skill} : name et description` }];

  const notePath = `.sdd/notes/${TICKET}.md`;
  if (!existsSync(join(sandbox, notePath))) {
    checks.push({ id: "note", ok: false, msg: `${notePath} n'existe pas : lance /${prefix}-note ${TICKET}` });
    return checks;
  }
  checks.push({ id: "note", ok: true, msg: notePath });

  const note = readFileSync(join(sandbox, notePath), "utf8");
  const ticketTitle = readFileSync(join(sandbox, `backlog/${TICKET}.md`), "utf8").split(/\r?\n/)[0].trim();
  const first = note.split(/\r?\n/)[0].trim();
  checks.push({
    id: "title",
    ok: first === ticketTitle,
    msg: first === ticketTitle ? "la ligne 1 est le titre du ticket" : `la ligne 1 est « ${first.slice(0, 60)} », attendu « ${ticketTitle} »`,
  });

  const risks = section(note, "Risques");
  const items = risks?.split(/\r?\n/).filter((l) => /^\s*(?:[-*+]|\d+\.)\s+\S/.test(l)).length ?? 0;
  checks.push({
    id: "risques",
    ok: items >= 2,
    msg: risks === null ? "pas de section ## Risques" : items >= 2 ? `## Risques : ${items} risques` : `## Risques ne liste que ${items} risque(s), il en faut 2`,
  });
  return checks;
}
