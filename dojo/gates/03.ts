// Gate 03, review (design §8.2, D3 of add-step-3-review): the `<p>-review` skill and the T1
// review it recorded and fixed. The review record checks are the reference checker's, from
// `lib/review.ts`, worded in French, without the bound on passes or how the loop ended: one
// review is enough. Neither a subagent, an agent file nor `notes.md` is checked here.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { MINE, walk } from "./lib/files";
import { freezeSubject, frozenCommit, implementFindings, implementOk, rootCommit } from "./lib/implement";
import { parseSpecDelta } from "./lib/parsers";
import { reviewFindings, type PassReport } from "./lib/review";
import { skillCheck } from "./lib/skill";
import type { Check, GateContext } from "./lib/types";

const TICKET = "T1";
const ID = "t1";

const folders = (dir: string, re: RegExp) =>
  existsSync(dir) ? readdirSync(dir).filter((n) => re.test(n) && statSync(join(dir, n)).isDirectory()) : [];
const quote = (items: string[], n = 3) => `« ${items.slice(0, n).join(" », « ")} »${items.length > n ? `, … (${items.length})` : ""}`;
const list = (items: string[], n = 3) => `${items.slice(0, n).join(", ")}${items.length > n ? `, … (${items.length})` : ""}`;

/**
 * The commit the review starts from: the newest `dojo: implement T1`, else the newest
 * `dojo: plan T1` (a sandbox frozen at step 2 only), else the root commit.
 */
export function reviewBase(sandbox: string): { sha: string; subject: string | null } {
  for (const phase of ["implement", "plan"]) {
    const subject = freezeSubject(phase, TICKET);
    const sha = frozenCommit(sandbox, subject);
    if (sha) return { sha, subject };
  }
  return { sha: rootCommit(sandbox) ?? "HEAD", subject: null };
}

/**
 * Whether a path a finding cites exists: from the sandbox root, from the change folder, or, for
 * a bare `file.ts`, as the name of a file of the app.
 */
function existsFrom(sandbox: string, folder: string): (path: string) => boolean {
  let names: Set<string> | null = null;
  return (path) => {
    if (existsSync(join(sandbox, path)) || existsSync(join(folder, path))) return true;
    if (path.includes("/")) return false;
    names ??= new Set(walk(sandbox, [".git", "node_modules", ".claude", MINE]).map((p) => basename(p)));
    return names.has(path);
  };
}

function passMessage(pass: PassReport, titles: number): string {
  const problems = [
    pass.noVerdict.length && `aucun verdict OK/KO pour ${quote(pass.noVerdict)} (le titre du scénario, mot pour mot)`,
    pass.noFile.length && `constat sans fichier qui existe : ${quote(pass.noFile.map((f) => `${f}…`))} ; cite seulement des fichiers qui existent (un notes.md absent ne compte pas)`,
    pass.critAllOk && "un [CRIT] alors que tous les verdicts sont OK : un [CRIT] va avec le KO du scénario non tenu",
    pass.unlabelled.length && `constat sans étiquette [CRIT]/[IMPT] : ${quote(pass.unlabelled.map((l) => l.slice(0, 40)))}`,
    pass.contradicts && `« No findings. » à côté de ${pass.findings} constat(s)`,
    pass.silent && "ni constat [CRIT]/[IMPT] ni ligne « No findings. » sous ### Findings",
  ].filter(Boolean);
  return problems.length ? problems.join(" ; ") : `${titles} verdict(s), ${pass.findings} constat(s)`;
}

export function gate({ sandbox, prefix }: GateContext): Check[] {
  const checks: Check[] = [skillCheck(sandbox, prefix, "review")];
  const add = (id: string, ok: boolean, msg: string) => checks.push({ id, ok, msg });

  const changes = join(sandbox, ".sdd/changes");
  const found = folders(changes, new RegExp(`^${ID}-`));
  if (found.length !== 1) {
    add(
      "change",
      false,
      found.length > 1
        ? `${found.length} dossiers ${ID}-* : ${found.join(", ")}. Garde-n'en qu'un seul`
        : `aucun dossier .sdd/changes/${ID}-* : le changement des étapes 1 et 2 manque (🛟 Sauve-moi de l'étape 2 le remet)`,
    );
    return checks;
  }
  const folder = join(changes, found[0]);
  const rel = `.sdd/changes/${found[0]}`;
  add("change", true, `${rel}/`);

  const reviewFile = join(folder, "review.md");
  if (!existsSync(reviewFile)) {
    add("review", false, `${rel}/review.md est introuvable : ton skill doit y écrire sa revue`);
    return checks;
  }
  const deltaFile = join(folder, "spec-delta.md");
  const titles = existsSync(deltaFile) ? parseSpecDelta(readFileSync(deltaFile, "utf8")).scenarios.map((s) => s.title) : [];
  const r = reviewFindings(readFileSync(reviewFile, "utf8"), titles, { exists: existsFrom(sandbox, folder) });
  add(
    "review",
    r.passesOk,
    !r.passes.length
      ? `${rel}/review.md est vide`
      : !r.numbered
        ? `les blocs ## Pass de review.md sont numérotés ${r.numbers.join(", ")} : ils doivent partir de 1, dans l'ordre`
        : r.headings
          ? `${rel}/review.md : ${r.passes.length} passe(s)`
          : `${rel}/review.md : une revue`,
  );
  if (!r.passesOk) return checks;
  for (const pass of r.passes) add(`review-${pass.n}`, pass.ok, passMessage(pass, titles.length));

  const base = reviewBase(sandbox);
  const f = implementFindings(sandbox, folder, base.sha, { suite: ID });
  const since = base.subject ? `depuis « ${base.subject} »` : "depuis le premier commit";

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

  const reviewRel = `${rel}/review.md`;
  const untracked = !tracked(sandbox, reviewRel);
  add(
    "committed",
    !untracked && implementOk.committed(f),
    untracked
      ? `review.md n'est pas commité : ton skill doit commiter sa revue avec ses corrections`
      : f.commits
        ? `${f.commits} commit(s) ${since}`
        : `aucun commit ${since} : ton skill doit commiter sa revue et ses corrections`,
  );

  add("clean", implementOk.clean(f), f.dirty.length ? `git status n'est pas propre : ${list(f.dirty)}` : "git status est propre");
  return checks;
}

/** True when git tracks the path. */
function tracked(sandbox: string, path: string): boolean {
  const r = spawnSync("git", ["ls-files", "--error-unmatch", "--", path], { cwd: sandbox, encoding: "utf8" });
  return r.status === 0;
}
