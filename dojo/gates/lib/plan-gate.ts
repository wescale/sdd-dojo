// The plan gate (design D6, §8.2), shared by gate 01 (T1) and gate 05 (T2): the `<p>-plan` skill
// and the change folder it wrote for the ticket. The plan checks are the reference checker's, from
// `plan.ts`, worded in French.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { planFindings, planOk } from "./plan";
import { skillCheck } from "./skill";
import type { Check, GateContext } from "./types";

const folders = (dir: string, re: RegExp) =>
  existsSync(dir) ? readdirSync(dir).filter((n) => re.test(n) && statSync(join(dir, n)).isDirectory()) : [];
const cut = (text: string, n = 60) => (text.length > n ? `${text.slice(0, n)}…` : text);

/** The plan checks on the `.sdd/changes/<ticket id>-*` folder: `ticket` is `T1` at step 1, `T2` at step 5. */
export function planGate({ sandbox, prefix }: GateContext, ticket: string): Check[] {
  const ID = ticket.toLowerCase();
  const checks: Check[] = [skillCheck(sandbox, prefix, "plan")];
  const add = (id: string, ok: boolean, msg: string) => checks.push({ id, ok, msg });

  const changes = join(sandbox, ".sdd/changes");
  const found = folders(changes, new RegExp(`^${ID}-`));
  if (found.length !== 1) {
    const upper = folders(changes, new RegExp(`^${ticket}-`));
    add(
      "change",
      false,
      found.length > 1
        ? `${found.length} dossiers ${ID}-* : ${found.join(", ")}. Garde-n'en qu'un seul`
        : upper.length
          ? `le dossier s'appelle ${upper[0]} : l'id doit être en minuscules, ${ID}-${upper[0].slice(ticket.length + 1)}`
          : `aucun dossier .sdd/changes/${ID}-* : lance /${prefix}-plan ${ticket}`,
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
