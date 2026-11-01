import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dojoDir } from "./testkit";
import { encodeProjectDir, extractSessions, type ExtractInput } from "./sessions";

const fixtures = join(dojoDir, "tools/fixtures/sessions");
const BUILD = "aaaa1111-0000-4000-8000-000000000001";
const PLAN = "bbbb2222-0000-4000-8000-000000000002";
const OLD = "cccc3333-0000-4000-8000-000000000003";
const UNKNOWN = "dddd4444-0000-4000-8000-000000000004";
const SINCE = "2026-11-01T12:30:00Z";

/** A config folder and a sandbox reached through a symlink; `files` are fixture names copied into the sandbox's project folder. */
function setup(files: string[] = [BUILD, PLAN, OLD, UNKNOWN], subagents = true) {
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "dojo-sessions-")));
  const real = join(tmp, "real-sandbox");
  mkdirSync(real);
  const link = join(tmp, "link-sandbox");
  symlinkSync(real, link);
  const configDir = join(tmp, "config");
  const project = join(configDir, "projects", encodeProjectDir(real));
  mkdirSync(project, { recursive: true });
  for (const f of files) writeFileSync(join(project, `${f}.jsonl`), readFileSync(join(fixtures, `${f}.jsonl`), "utf8").replaceAll("/SANDBOX", real));
  if (subagents) cpSync(join(fixtures, BUILD), join(project, BUILD), { recursive: true });
  const input: ExtractInput = { sandbox: link, skill: "dp-implement", since: SINCE, configDir, env: {} };
  return { tmp, real, link, configDir, project, input };
}

describe("extractSessions", () => {
  it("finds the sessions under the real path of a symlinked sandbox and keeps the skill's sessions only", () => {
    const { input, real } = setup();
    const out = extractSessions(input);
    expect(out.reason).toBeUndefined();
    expect(out.sessions).toBe(1);
    expect(out.text.split("\n")[0]).toBe(`sessions of dp-implement in ${real} since ${SINCE}: 1 (claude 2.1.316)`);
    expect(out.text).toContain("## session aaaa1111 · 2026-11-01 12:40–13:05 UTC");
    expect(out.text).not.toContain("/dp-plan");
  });

  it("selects by skill name: the plan session for dp-plan, not the build one", () => {
    const { input } = setup();
    const out = extractSessions({ ...input, skill: "dp-plan", since: "2026-11-01T12:00:00Z" });
    expect(out.sessions).toBe(1);
    expect(out.text).toContain("[12:10] command: /dp-plan T1");
    expect(out.text).not.toContain("skill-creator");
  });

  it("keeps typed and pasted text, commands with arguments and answers", () => {
    const out = extractSessions(setup().input).text;
    expect(out).toContain('[12:40] typed: Utilise skill-creator pour créer un skill nommé "dp-implement".\n  À partir d\'un id de ticket');
    expect(out).toContain("[12:55] typed: Ajoute une règle : pas de `any` dans le code.");
    expect(out).toContain("[13:02] command: /dp-implement T1");
    expect(out).toContain("[13:05] command: /skill-creator:skill-creator améliore dp-implement : notes.md avec ## Deviations");
    expect(out).toContain('[13:03] answer: The user answered: "Format ?"="Markdown"');
    expect(out).toContain("[13:04] answer (free text): « Demande plutôt les tests d'abord. »");
  });

  it("marks a picked option with its description and the other options, and free text as such", () => {
    const out = extractSessions(setup().input).text;
    expect(out).toContain("[12:52] answer (picked): « Où chercher les risques ? » → « Ticket seul » (Les risques viennent du ticket seul.) ; other options: « Ticket et code », « Code seul »");
    expect(out).toContain("[12:52] answer (free text): « Seuil de couverture ? » → « 90 % sur les fichiers modifiés »");
    expect(out).toContain("[12:52] answer (picked): « Lancer les évals ? » → « Oui » (Lance les évals.) ; no other option");
  });

  it("leaves out skill text, hand-backs, local commands, sidechains, interruptions, other tool output, images and subagent files", () => {
    const out = extractSessions(setup().input).text;
    for (const text of ["INJECTED SKILL TEXT", "Launching skill", "SUBAGENT REPORT", "PEER WITHOUT META", "LOCAL CAVEAT", "LOCAL STDOUT", "/exit", "SIDECHAIN TEXT", "Request interrupted", "REMINDER TEXT", "OTHER TOOL OUTPUT", "SUBAGENT TYPED", "J'écris", "OLD JOURNEY"]) {
      expect(out).not.toContain(text);
    }
  });

  it("drops messages before the window, even inside a kept session", () => {
    const { input } = setup();
    const out = extractSessions({ ...input, since: "2026-11-01T12:41:00Z" }).text;
    expect(out).not.toContain("Utilise skill-creator");
    expect(out).toContain("[12:52]");
  });

  it("keeps every message without a window, an earlier journey included", () => {
    const { input } = setup();
    const out = extractSessions({ ...input, since: undefined });
    expect(out.sessions).toBe(2);
    expect(out.text).toContain("OLD JOURNEY");
    expect(out.text.split("\n")[0]).toMatch(/: 2 \(claude 2\.1\.316\)$/);
  });

  it("bounds each message and the total, dropping the oldest first and counting them", () => {
    const { input, project, real } = setup([BUILD], false);
    const big = (at: string, text: string) => JSON.stringify({ type: "user", timestamp: at, cwd: real, version: "2.1.316", message: { content: text } });
    writeFileSync(join(project, "eeee5555.jsonl"), [big("2026-11-01T15:00:00Z", `dp-implement ${"x".repeat(5000)}`), big("2026-11-01T15:01:00Z", "dernier message")].join("\n"));
    const out = extractSessions({ ...input, maxTotal: 1500 });
    expect(out.text).toMatch(/\(\d+ older message\(s\) left out\)/);
    expect(out.text).toContain("[15:01] typed: dernier message");
    expect(out.text).not.toContain("Utilise skill-creator");
    const full = extractSessions(input).text;
    const line = full.split("\n").find((l) => l.startsWith("[15:00]"))!;
    expect(line.length).toBeLessThanOrEqual(4_000 + 8);
    expect(line.endsWith("…")).toBe(true);
  });

  it("says why there is no session", () => {
    const { input, configDir } = setup([PLAN], false);
    expect(extractSessions(input).text).toBe(`no session: no session mentions dp-implement since ${SINCE}`);
    expect(extractSessions({ ...input, sandbox: join(configDir, "elsewhere") }).text).toMatch(/^no session: no folder for /);
    expect(extractSessions({ ...input, since: "2026-12-01T00:00:00Z", skill: "dp-plan" }).reason).toMatch(/^no session mentions dp-plan/);
    expect(extractSessions({ ...setup([UNKNOWN], false).input }).text).toBe("no session: unknown format in 1 session(s)");
    expect(extractSessions({ ...input, env: { DOJO_SESSIONS: "off" } }).text).toBe("no session: disabled");
  });

  it("skips a bad line and keeps the rest of the session", () => {
    // The build fixture starts with a non-JSON line and a line without type.
    expect(readFileSync(join(fixtures, `${BUILD}.jsonl`), "utf8")).toContain("{this line is not json");
    expect(extractSessions(setup([BUILD], false).input).sessions).toBe(1);
  });

  it("skips and counts a file that throws, and keeps the other session", () => {
    const { input, project } = setup([BUILD], false);
    mkdirSync(join(project, "ffff6666.jsonl")); // reading a folder throws EISDIR
    const out = extractSessions(input);
    expect(out.sessions).toBe(1);
    expect(out.text).toContain("(1 session(s) skipped: unreadable)");
  });

  it("skips a file over the size limit", () => {
    const { input } = setup([BUILD], false);
    expect(extractSessions({ ...input, maxFileBytes: 100 }).text).toBe("no session: 1 session(s) skipped: unreadable");
  });

  it("turns an error outside the file loop into « no session: error … » and never throws", () => {
    const { input, configDir } = setup([], false);
    const tmp = mkdtempSync(join(tmpdir(), "dojo-sessions-bad-"));
    writeFileSync(join(tmp, "projects"), "a file, not a folder");
    expect(extractSessions({ ...input, configDir: tmp }).text).toMatch(/^no session: error /);
    expect(() => extractSessions({ ...input, configDir, sandbox: undefined as unknown as string })).not.toThrow();
    expect(extractSessions({ ...input, sandbox: undefined as unknown as string }).text).toMatch(/^no session: error /);
  });

  it("falls back to folders sharing the first 100 characters, filtered by cwd", () => {
    const { input, configDir, real, project } = setup([], false);
    rmSync(project, { recursive: true });
    const shortened = join(configDir, "projects", `${encodeProjectDir(real).slice(0, 100)}-x1`);
    mkdirSync(shortened, { recursive: true });
    writeFileSync(join(shortened, `${BUILD}.jsonl`), readFileSync(join(fixtures, `${BUILD}.jsonl`), "utf8").replaceAll("/SANDBOX", real));
    writeFileSync(join(shortened, "gggg7777.jsonl"), JSON.stringify({ type: "user", timestamp: "2026-11-01T13:00:00Z", cwd: "/somewhere/else", message: { content: "dp-implement ailleurs" } }));
    const out = extractSessions(input);
    expect(out.sessions).toBe(1);
    expect(out.text).not.toContain("ailleurs");
  });
});

describe("dojo.ts sessions", () => {
  const cli = (args: string[], env: Record<string, string>) =>
    spawnSync("npx", ["tsx", "tools/dojo.ts", "sessions", ...args], { cwd: dojoDir, encoding: "utf8", env: { ...process.env, DOJO_STATE_DIR: mkdtempSync(join(tmpdir(), "dojo-state-")), ...env } });

  it("prints the extract without any progress file", () => {
    const { link, configDir } = setup();
    const r = cli(["--sandbox", link, "--skill", "dp-implement", "--since", SINCE], { CLAUDE_CONFIG_DIR: configDir });
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^sessions of dp-implement in .*: 1 \(claude 2\.1\.316\)\n/);
    expect(r.stdout).toContain("[13:02] command: /dp-implement T1");
  });

  it("exits 0 on « no session » and on an internal error, 2 on a usage error", () => {
    const { link, configDir } = setup([PLAN], false);
    const none = cli(["--sandbox", link, "--skill", "dp-implement"], { CLAUDE_CONFIG_DIR: configDir });
    expect([none.status, none.stdout.trim()]).toEqual([0, "no session: no session mentions dp-implement"]);
    const bad = mkdtempSync(join(tmpdir(), "dojo-sessions-bad-"));
    writeFileSync(join(bad, "projects"), "not a folder");
    const error = cli(["--sandbox", link, "--skill", "dp-implement"], { CLAUDE_CONFIG_DIR: bad });
    expect(error.status).toBe(0);
    expect(error.stdout).toMatch(/^no session: error /);
    expect(cli(["--skill", "dp-implement"], {}).status).toBe(2);
  });
});
