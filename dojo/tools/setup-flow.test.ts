// The step 0 commands, as the conductor calls them: welcome, prefix, plan, apply, check, resume.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { run } from "./dojo";
import { argvOf } from "./panel";
import { loadProgress, progressFile } from "./progress";
import type { ScreenOutput } from "./screens";
import { dojoDir, freshStateDir, gitSandbox, write } from "./testkit";

const templateDeps = join(dojoDir, "sandbox-template/node_modules");

/** Steps 0 (the real setup file) and 1 (the demo step renumbered). */
function content(): string {
  const root = mkdtempSync(join(tmpdir(), "dojo-content-"));
  write(root, {
    "steps/00-setup.md": readFileSync(join(dojoDir, "steps/00-setup.md"), "utf8"),
    "steps/01-plan.md": readFileSync(join(dojoDir, "fixtures/demo/steps/99-demo.md"), "utf8").replace("step: 99", "step: 1").replace("title: Note", "title: Plan"),
  });
  return root;
}

function configDir(withSkillCreator: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), "claude-config-"));
  mkdirSync(join(dir, "plugins"));
  const plugins = withSkillCreator ? { "skill-creator@claude-plugins-official": [{ scope: "user" }] } : {};
  writeFileSync(join(dir, "plugins/installed_plugins.json"), JSON.stringify({ version: 2, plugins }));
  return dir;
}

/** An existing sandbox with its dependencies: setup only has gate 00 left to run. */
function readySandbox(): string {
  const sandbox = gitSandbox();
  symlinkSync(templateDeps, join(sandbox, "node_modules"));
  return sandbox;
}

const actions = (out: unknown) => (out as ScreenOutput).menu!.options.map((o) => o.action);
const labels = (out: unknown) => (out as ScreenOutput).menu!.options.map((o) => o.label);
const text = (out: unknown) => (out as ScreenOutput).text;

let savedConfig: string | undefined;
beforeEach(() => {
  freshStateDir();
  savedConfig = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = configDir(true);
});
afterEach(() => {
  if (savedConfig === undefined) delete process.env.CLAUDE_CONFIG_DIR;
  else process.env.CLAUDE_CONFIG_DIR = savedConfig;
});

describe("before setup", () => {
  it("asks for the prefix, with « Retour » back to the welcome screen", async () => {
    const out = await run(["screen", "setup-prefix", "--content", content()]);
    expect(text(out)).toContain("ÉTAPE 0 — INSTALLATION");
    expect(actions(out)).toContain("back");
    expect(await run(["screen", "current"])).toMatchObject({ screen: "welcome" });
  });

  it("refuses an invalid prefix with the rule, and creates nothing", async () => {
    await expect(run(["setup-plan", "--prefix", "DP-1"])).rejects.toThrow(/préfixe refusé, « DP-1 » : 2 à 6 lettres/);
    await expect(run(["setup-plan", "--prefix", "ref"])).rejects.toThrow(/réservé/);
    expect(existsSync(progressFile())).toBe(false);
  });

  it("shows the plan for a new sandbox without creating it", async () => {
    const sandbox = join(mkdtempSync(join(tmpdir(), "setup-")), "sandbox");
    const out = await run(["setup-plan", "--prefix", "dp", "--sandbox", sandbox, "--content", content()]);
    expect(text(out)).toContain("✨ NOUVEAU");
    expect(text(out)).toContain("npm ci");
    expect(text(out)).toContain('   3. git init\n      git add -A\n      git -c user.name=dp -c user.email=dp@dojo.local \\\n          commit -m "initial catalog app"');
    expect(text(out)).not.toContain("npm run reset");
    expect(actions(out)).toEqual(["setup-apply:dp", "setup-prefix"]);
    expect(labels(out)).toEqual(["✅ Vas-y", "✏️ Changer de préfixe"]);
    expect(existsSync(sandbox)).toBe(false);
    expect(existsSync(progressFile())).toBe(false);
  });

  it("keeps an existing sandbox and shows the reset command without running it", async () => {
    const sandbox = gitSandbox();
    const out = await run(["setup-plan", "--prefix", "dp", "--sandbox", sandbox, "--content", content()]);
    expect(text(out)).toContain("déjà là : je le garde tel quel");
    expect(text(out)).toContain("   Pour repartir de zéro, depuis dojo/ :\n     npm run reset -- --yes\n   puis relance claude dans dojo/.");
    expect(text(out)).not.toContain("rm -rf");
    expect(text(out)).toContain("1. (déjà fait) copie de sandbox-template/");
    expect(existsSync(join(sandbox, "src/app.ts"))).toBe(true);
  });
});

describe.skipIf(!existsSync(templateDeps))("setup and resume", { timeout: 60_000 }, () => {
  it("fails without skill-creator, resumes there, then passes on « revérifie » and leads to step 1", async () => {
    process.env.CLAUDE_CONFIG_DIR = configDir(false);
    const sandbox = readySandbox();
    const failed = await run(["setup-apply", "--prefix", "dp", "--sandbox", sandbox, "--content", content()]);
    expect(text(failed)).toMatch(/✗ skill-creator +skill-creator est introuvable[^\n]*\n +\/plugin install skill-creator@claude-plugins-official/);
    expect(labels(failed)).toEqual(["🔁 J'ai installé, revérifie", "📋 Revoir le plan"]);
    expect(actions(failed)).toEqual(["setup-check", "setup-plan"]);
    expect(loadProgress()).toMatchObject({ prefix: "dp", current: { step: 0, screen: "setup" }, steps: { 0: { status: "open" } } });

    // The intro panels follow a passed setup only, like the big picture.
    const before = readFileSync(progressFile(), "utf8");
    for (const name of ["intro-sdd", "intro-skills", "intro-skill-creator"]) {
      await expect(run(["screen", name])).rejects.toThrow("cet écran suit une installation réussie");
    }
    expect(readFileSync(progressFile(), "utf8")).toBe(before);

    // A new conductor session only has the file to go on.
    const resumed = await run(["state"]);
    expect(text(resumed)).toContain("Bon retour, dp");
    expect(labels(resumed)[0]).toContain("revérifie");
    expect(text(await run(["setup-plan"]))).toContain("Préfixe : dp");

    process.env.CLAUDE_CONFIG_DIR = configDir(true);
    const passed = await run(["setup-check"]);
    expect(text(passed)).toContain("⚪ CEINTURE BLANCHE");
    expect(actions(passed)).toEqual(["intro-sdd"]);
    expect(loadProgress()).toMatchObject({ steps: { 0: { status: "passed", stars: 0 } }, achievements: [] });

    const sdd = await run(["screen", "intro-sdd"]);
    expect(sdd).toMatchObject({ screen: "intro-sdd" });
    expect(actions(sdd)).toEqual(["intro-skills", "skip-intro"]);
    const skills = await run(["screen", "intro-skills"]);
    expect(actions(skills)).toEqual(["intro-skill-creator"]);
    // A new conductor session resumes on « Tes skills ».
    const again = await run(["state"]);
    expect(again).toMatchObject({ screen: "intro-skills" });
    expect(actions(again)).toEqual(["intro-skill-creator"]);
    expect(loadProgress()?.current).toEqual({ step: 0, screen: "intro-skills" });
    const creator = await run(["screen", "intro-skill-creator"]);
    expect(creator).toMatchObject({ screen: "intro-skill-creator" });
    expect(actions(creator)).toEqual(["big-picture"]);

    const picture = await run(["screen", "big-picture"]);
    expect(picture).toMatchObject({ screen: "big-picture" });
    expect(actions(picture)).toEqual(["app-overview"]);
    expect(await run(["state"])).toMatchObject({ screen: "big-picture" });
    const app = await run(["screen", "app-overview"]);
    expect(app).toMatchObject({ screen: "app-overview" });
    expect(actions(app)).toEqual(["how-it-works"]);
    expect(await run(["state"])).toMatchObject({ screen: "app-overview" });
    expect(loadProgress()?.current).toEqual({ step: 0, screen: "app-overview" });
    const how = await run(["screen", "how-it-works"]);
    expect(actions(how)).toEqual(["advance"]);
    expect(await run(["advance"])).toMatchObject({ screen: "brief" });
    expect(loadProgress()?.current).toEqual({ step: 1, screen: "brief" });
    await expect(run(["setup-check"])).rejects.toThrow(/installation est terminée/);
  });

  it("⏭ Passer l'intro lands on the big picture and changes nothing else", async () => {
    await run(["setup-apply", "--prefix", "dp", "--sandbox", readySandbox(), "--content", content()]);
    await run(["screen", "intro-sdd"]);
    const before = loadProgress()!;
    const skip = argvOf("skip-intro")!;
    expect(skip).toEqual(["screen", "big-picture"]);
    const picture = await run(skip);
    expect(picture).toMatchObject({ screen: "big-picture" });
    expect(actions(picture)).toEqual(["app-overview"]);
    expect(loadProgress()).toEqual({ ...before, current: { step: 0, screen: "big-picture" } });
  });

  it("resumes on a failed npm test with « revérifie » in the menu", async () => {
    const sandbox = readySandbox();
    writeFileSync(join(sandbox, "tests/broken.test.ts"), 'import { it, expect } from "vitest";\nit("is red", () => expect(1).toBe(2));\n');
    const failed = await run(["setup-apply", "--prefix", "dp", "--sandbox", sandbox, "--content", content()]);
    expect(text(failed)).toMatch(/✗ tests +npm test est rouge :/);
    const resumed = await run(["state"]);
    expect(text(resumed)).toContain("npm test est rouge");
    expect(labels(resumed)).toEqual(["🔁 J'ai corrigé, revérifie", "📋 Revoir le plan"]);
    await expect(run(["hint"])).rejects.toThrow(/pas d'indice/);
    await expect(run(["rescue-plan"])).rejects.toThrow(/setup-check/);
  });

  it("shows the failed setup command and its last lines above the checks", async () => {
    const sandbox = gitSandbox();
    writeFileSync(join(sandbox, "package-lock.json"), "{ broken");
    const out = await run(["setup-apply", "--prefix", "dp", "--sandbox", sandbox, "--content", content()]);
    expect(text(out)).toMatch(/^ ✗ L'installation s'est arrêtée : installe les dépendances \(lockfile\)\n   \$ npm ci\n   │ /);
    expect(text(out)).toContain("✗ deps");
    expect(loadProgress()?.setupError).toMatchObject({ command: "npm ci" });
  });
});
