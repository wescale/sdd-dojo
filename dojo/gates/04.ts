// Gate 04, archive (design §8.2, D2 of add-step-4-archive): the `<p>-archive` skill and the T1
// change it put away. The folder must have moved, not been copied, to a dated folder of
// `.sdd/archive/` with the same slug, and the move must be committed on a clean tree. No code
// runs: the archive does not touch the app. The living spec is ⭐⭐ (rubric 04), never checked
// here, and neither is `notes.md`.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { commitsSince, dirtyPaths, phaseBase } from "./lib/implement";
import { skillCheck } from "./lib/skill";
import type { Check, GateContext } from "./lib/types";

const TICKET = "T1";
const ID = "t1";
const DATED = new RegExp(`^(\\d{4}-\\d{2}-\\d{2})-${ID}-(.+)$`);

const folders = (dir: string, re: RegExp) =>
  existsSync(dir) ? readdirSync(dir).filter((n) => re.test(n) && statSync(join(dir, n)).isDirectory()) : [];
const list = (items: string[], n = 3) => `${items.slice(0, n).join(", ")}${items.length > n ? `, … (${items.length})` : ""}`;

/** The commit the archive starts from: `dojo: review T1`, else `implement`, else `plan`, else the root. */
export const archiveBase = (sandbox: string) => phaseBase(sandbox, TICKET, ["review", "implement", "plan"]);

/** A real calendar day, `AAAA-MM-JJ`. */
function validDate(date: string): boolean {
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

/** The slug of the T1 change folder in a commit (`list-environment-deploys`), or null. */
function slugAt(sandbox: string, sha: string): string | null {
  const r = spawnSync("git", ["ls-tree", "-d", "--name-only", sha, ".sdd/changes/"], { cwd: sandbox, encoding: "utf8" });
  if (r.status !== 0) return null;
  const names = r.stdout.split("\n").map((l) => l.trim().split("/").pop()!).filter((n) => n.startsWith(`${ID}-`));
  return names.length === 1 ? names[0].slice(ID.length + 1) : null;
}

/** True when git tracks the path. */
function tracked(sandbox: string, path: string): boolean {
  return spawnSync("git", ["ls-files", "--error-unmatch", "--", path], { cwd: sandbox, encoding: "utf8" }).status === 0;
}

export function gate({ sandbox, prefix }: GateContext): Check[] {
  const checks: Check[] = [skillCheck(sandbox, prefix, "archive")];
  const add = (id: string, ok: boolean, msg: string) => checks.push({ id, ok, msg });

  const base = archiveBase(sandbox);
  const slug = slugAt(sandbox, base.sha);
  const expected = `<AAAA-MM-JJ>-${ID}-${slug ?? "<slug>"}`;

  const left = folders(join(sandbox, ".sdd/changes"), new RegExp(`^${ID}-`));
  add(
    "left",
    left.length === 0,
    left.length
      ? `${left.map((n) => `.sdd/changes/${n}/`).join(", ")} est encore là : ton skill doit déplacer le dossier (git mv), pas le copier`
      : `plus aucun dossier .sdd/changes/${ID}-*`,
  );

  const archive = join(sandbox, ".sdd/archive");
  const candidates = folders(archive, new RegExp(`(^|-)${ID}-`));
  const dated = candidates.filter((n) => DATED.test(n));
  let archived: string | null = null;
  const problem = (() => {
    if (!candidates.length) return `aucun dossier .sdd/archive/${expected}/ : ton skill doit y déplacer le changement`;
    if (dated.length > 1) return `${dated.length} dossiers archivés pour ${TICKET} : ${list(dated)}. Garde-n'en qu'un seul`;
    if (!dated.length) return `.sdd/archive/${candidates[0]}/ n'a pas de date : le nom attendu est ${expected}`;
    const [, date, got] = DATED.exec(dated[0])!;
    if (!validDate(date)) return `.sdd/archive/${dated[0]}/ : « ${date} » n'est pas une date AAAA-MM-JJ`;
    if (slug && got !== slug) return `.sdd/archive/${dated[0]}/ a le slug « ${got} », le changement s'appelait ${ID}-${slug} : garde le même slug`;
    const missing = ["spec-delta.md", "tasks.md"].filter((f) => !existsSync(join(archive, dated[0], f)));
    if (missing.length) return `.sdd/archive/${dated[0]}/ n'a pas ${missing.join(" ni ")} : le dossier doit partir entier`;
    archived = dated[0];
    return null;
  })();
  add("archived", !problem, problem ?? `.sdd/archive/${archived}/`);
  if (left.length || !archived) return checks;

  const since = base.subject ? `depuis « ${base.subject} »` : "depuis le premier commit";
  const commits = commitsSince(sandbox, base.sha);
  const isTracked = tracked(sandbox, `.sdd/archive/${archived}/spec-delta.md`);
  add(
    "committed",
    isTracked && commits > 0,
    !isTracked
      ? "l'archive n'est pas commitée : ton skill doit commiter le dossier déplacé"
      : commits
        ? `${commits} commit(s) ${since}`
        : `aucun commit ${since} : ton skill doit commiter l'archive`,
  );

  const dirty = dirtyPaths(sandbox);
  add("clean", !dirty.length, dirty.length ? `git status n'est pas propre : ${list(dirty)}` : "git status est propre");
  return checks;
}
