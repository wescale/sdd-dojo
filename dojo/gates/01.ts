// Gate 01, plan (design D6, §8.2): the `<p>-plan` skill and the T1 change folder it wrote. The
// plan checks are the reference checker's, from `lib/plan.ts`, worded in French.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseFrontmatter } from "./lib/parsers";
import { planFindings, planOk } from "./lib/plan";
import type { Check, GateContext } from "./lib/types";

const TICKET = "T1";
const ID = TICKET.toLowerCase();

const folders = (dir: string, re: RegExp) =>
  existsSync(dir) ? readdirSync(dir).filter((n) => re.test(n) && statSync(join(dir, n)).isDirectory()) : [];
const cut = (text: string, n = 60) => (text.length > n ? `${text.slice(0, n)}…` : text);

function skillCheck(sandbox: string, prefix: string): Check {
  const skill = `.claude/skills/${prefix}-plan/SKILL.md`;
  const fm = existsSync(join(sandbox, skill)) ? parseFrontmatter(readFileSync(join(sandbox, skill), "utf8"))?.data : undefined;
  const problem = !fm
    ? `${skill} est introuvable ou n'a pas de frontmatter`
    : fm.name !== `${prefix}-plan`
      ? `le frontmatter dit name: ${fm.name || "(vide)"}, attendu ${prefix}-plan`
      : !fm.description
        ? "le frontmatter n'a pas de description"
        : null;
  return { id: "skill", ok: !problem, msg: problem ?? `${skill} : name et description` };
}

export function gate({ sandbox, prefix }: GateContext): Check[] {
  const checks: Check[] = [skillCheck(sandbox, prefix)];
  const add = (id: string, ok: boolean, msg: string) => checks.push({ id, ok, msg });

  const changes = join(sandbox, ".sdd/changes");
  const found = folders(changes, new RegExp(`^${ID}-`));
  if (found.length !== 1) {
    const upper = folders(changes, new RegExp(`^${TICKET}-`));
    add(
      "change",
      false,
      found.length > 1
        ? `${found.length} dossiers ${ID}-* : ${found.join(", ")}. Garde-n'en qu'un seul`
        : upper.length
          ? `le dossier s'appelle ${upper[0]} : l'id doit être en minuscules, ${ID}-${upper[0].slice(TICKET.length + 1)}`
          : `aucun dossier .sdd/changes/${ID}-* : lance /${prefix}-plan ${TICKET}`,
    );
    return checks;
  }
  const folder = join(changes, found[0]);
  add("change", true, `.sdd/changes/${found[0]}/`);

  const f = planFindings(sandbox, folder, { base: sandbox });
  add("files", !f.missing.length, f.missing.length ? `il manque ${f.missing.join(", ")}` : "proposal.md, spec-delta.md, tasks.md");
  if (f.missing.length) return checks;

  const call = f.needsYourCall!;
  const open = call.items.filter((i) => i.status === "OPEN").length;
  add(
    "needs-your-call",
    planOk.needsYourCall(f),
    !call.found
      ? "proposal.md n'a pas de section ## Needs your call"
      : call.empty
        ? "la section ## Needs your call est vide"
        : call.unmarked.length
          ? `point(s) sans [OPEN] ni [DECIDED] : « ${call.unmarked.map((l) => cut(l)).join(" » | « ")} »`
          : call.nothingToDecide
            ? `rien à trancher : « ${cut(call.nothingToDecide)} »`
            : `${call.items.length} point(s), dont ${open} [OPEN]`,
  );

  add("domain", planOk.domain(f), f.domain ? `Domain: ${f.domain}` : "spec-delta.md n'a pas de ligne Domain: <domaine>");

  const sc = f.scenarios!;
  add(
    "scenarios",
    planOk.scenarios(f),
    [
      `${sc.count} scénario(s)${sc.count < 2 ? ", il en faut au moins 2" : ""}`,
      sc.incomplete.length && `sans WHEN ou sans THEN : ${sc.incomplete.join(", ")}`,
      sc.duplicates.length && `titres en double : ${sc.duplicates.join(", ")}`,
    ]
      .filter(Boolean)
      .join(" ; "),
  );

  const tasks = f.tasks!;
  const lines = (list: { line: number; text: string }[]) => list.map((t) => `ligne ${t.line} « ${cut(t.text, 50)} »`).join(", ");
  add(
    "tasks",
    planOk.tasks(f),
    [
      `${tasks.count} tâche(s)${tasks.count < 3 ? ", il en faut au moins 3" : ""}`,
      tasks.withoutCommand.length && `sans commande de validation en fin de ligne : ${lines(tasks.withoutCommand)}`,
      tasks.malformed.length && `case qui n'est pas - [ ] ou - [x] : ${lines(tasks.malformed)}`,
    ]
      .filter(Boolean)
      .join(" ; "),
  );

  const paths = f.paths!;
  add(
    "paths",
    planOk.paths(f),
    paths.invented.length
      ? `chemin(s) introuvable(s) dans le sandbox, et qu'aucune tâche précédente ne crée : ${paths.invented.join(", ")}`
      : paths.notCreated.length
        ? `tâche(s) cochée(s) dont le fichier créé manque : ${paths.notCreated.join(", ")}`
        : `${paths.cited} chemin(s) cité(s), tous réels`,
  );
  return checks;
}
