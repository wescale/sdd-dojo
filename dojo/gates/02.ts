// Gate 02, implement (design §8.2, D3 of add-step-2-implement): the `<p>-implement` skill and
// the T1 plan it carried out. The implement checks are the reference checker's, from
// `lib/implement.ts`, worded in French. `[OPEN]` items and `notes.md` are not checked here: they
// earn stars (rubric 02), they do not block.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { implementFindings, implementOk, planCommit, planSubject } from "./lib/implement";
import { skillCheck } from "./lib/skill";
import type { Check, GateContext } from "./lib/types";

const TICKET = "T1";
const ID = "t1";

const folders = (dir: string, re: RegExp) =>
  existsSync(dir) ? readdirSync(dir).filter((n) => re.test(n) && statSync(join(dir, n)).isDirectory()) : [];
const cut = (text: string, n = 60) => (text.length > n ? `${text.slice(0, n)}…` : text);
const list = (items: string[], n = 3) => `${items.slice(0, n).join(", ")}${items.length > n ? `, … (${items.length})` : ""}`;

export function gate({ sandbox, prefix }: GateContext): Check[] {
  const checks: Check[] = [skillCheck(sandbox, prefix, "implement")];
  const add = (id: string, ok: boolean, msg: string) => checks.push({ id, ok, msg });

  const changes = join(sandbox, ".sdd/changes");
  const found = folders(changes, new RegExp(`^${ID}-`));
  if (found.length !== 1) {
    add(
      "change",
      false,
      found.length > 1
        ? `${found.length} dossiers ${ID}-* : ${found.join(", ")}. Garde-n'en qu'un seul`
        : `aucun dossier .sdd/changes/${ID}-* : le plan de l'étape 1 manque (🆘 Sauve-moi de l'étape 1 le remet)`,
    );
    return checks;
  }
  const folder = join(changes, found[0]);
  add("change", true, `.sdd/changes/${found[0]}/`);

  const base = planCommit(sandbox, TICKET) ?? "HEAD";
  const f = implementFindings(sandbox, folder, base, { suite: ID });
  const since = "depuis le commit du plan";

  const unticked = f.tasks.unticked;
  add(
    "ticked",
    implementOk.ticked(f),
    !f.tasks.count
      ? "tasks.md n'a aucune tâche - [ ]"
      : unticked.length
        ? `case(s) non cochée(s) dans tasks.md : ${unticked.map((t) => `ligne ${t.line} « ${cut(t.text, 50)} »`).join(", ")}`
        : `${f.tasks.count} tâche(s), toutes cochées`,
  );

  add(
    "tests-changed",
    implementOk.testsChanged(f),
    f.testsChanged.length ? `${f.testsChanged.length} fichier(s) de test ajouté(s) ou modifié(s) : ${list(f.testsChanged)}` : `aucun fichier de tests/ ajouté ou modifié ${since}`,
  );

  const t = f.npmTest;
  add(
    "npm-test",
    implementOk.npmTest(f),
    !t.passed
      ? `npm test échoue : ${t.summary || "aucune sortie"}`
      : t.testScript !== t.templateScript
        ? `le script test est « ${t.testScript} », celui du template est « ${t.templateScript} »`
        : t.problem
          ? `des tests sont skip ou todo : ${t.summary}`
          : `npm test : ${t.summary}`,
  );

  const s = f.acceptance;
  add(
    "acceptance",
    implementOk.acceptance(f),
    !s.ran
      ? `la suite d'acceptation de ${TICKET} n'a pas pu tourner : ${s.error}`
      : s.failed.length
        ? `suite d'acceptation de ${TICKET} : ${s.failed.length}/${s.total} en échec : « ${s.failed.join(" » | « ")} »`
        : !s.passed
          ? `la suite d'acceptation de ${TICKET} échoue hors des tests (import, compilation)`
          : `suite d'acceptation de ${TICKET} : ${s.total}/${s.total}`,
  );

  add(
    "committed",
    implementOk.committed(f),
    f.commits ? `${f.commits} commit(s) ${since}` : `aucun commit ${since} (« ${planSubject(TICKET)} ») : ton skill doit commiter son travail`,
  );

  add(
    "clean",
    implementOk.clean(f),
    f.dirty.length ? `git status n'est pas propre : ${list(f.dirty)}` : "git status est propre",
  );
  return checks;
}
