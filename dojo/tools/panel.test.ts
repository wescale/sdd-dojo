import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { main, run } from "./dojo";
import { gallery } from "./gallery";
import { buttonOf, columns, lineText, panelFile, panelRows, promptPath, WIDTH, type Panel, type Tab } from "./panel";
import { bonusContent, dojoDir, freshStateDir, passingDemoSandbox } from "./testkit";
import type { Action } from "./screens";

const option = (action: Action, label = "x") => ({ key: "A", label, description: "", action });

describe("buttonOf", () => {
  // Every action of the union, and what its button runs.
  const cases: [Action, unknown][] = [
    ["setup-prefix", { tool: ["screen", "setup-prefix"] }],
    ["setup-plan", { tool: ["setup-plan"] }],
    ["setup-plan:dp", { tool: ["setup-plan", "--prefix", "dp"] }],
    ["setup-apply", { tool: ["setup-apply"] }],
    ["setup-apply:dp", { tool: ["setup-apply", "--prefix", "dp"] }],
    ["setup-check", { tool: ["setup-check"] }],
    ["intro-sdd", { tool: ["screen", "intro-sdd"] }],
    ["intro-skills", { tool: ["screen", "intro-skills"] }],
    ["intro-skill-creator", { tool: ["screen", "intro-skill-creator"] }],
    ["skip-intro", { tool: ["screen", "big-picture"] }],
    ["big-picture", { tool: ["screen", "big-picture"] }],
    ["app-overview", { tool: ["screen", "app-overview"] }],
    ["how-it-works", { tool: ["screen", "how-it-works"] }],
    ["gate", { conductor: "gate" }],
    ["hint", { tool: ["hint"] }],
    ["rescue-plan", { tool: ["rescue-plan"] }],
    ["rescue-apply", { tool: ["rescue-apply"] }],
    ["progress", { tool: ["progress"] }],
    ["advance", { tool: ["advance"] }],
    ["improve", { tool: ["screen", "improve"] }],
    ["back", { tool: ["screen", "current"] }],
    ["brief", { tool: ["screen", "brief"] }],
    ["compare", { conductor: "compare" }],
    ["freeze-apply", { tool: ["freeze-apply"] }],
    ["replay-plan", { tool: ["replay-plan"] }],
    ["replay-apply", { tool: ["replay-apply"] }],
  ];

  it.each(cases)("%s", (action, run) => {
    const b = buttonOf(option(action));
    expect(b.run).toEqual(run);
    expect(b.hotkey).toMatch(/^[a-z]$/);
  });

  it("shortens the long menu labels", () => {
    expect(buttonOf(option("rescue-plan", "🛟 Sauve-moi (solution de référence, ⭐ fixe)")).label).toBe("🛟 Sauve-moi");
    expect(buttonOf(option("gate", "✅ J'ai terminé, valide mon étape")).label).toBe("✅ Vérifier");
  });
});

const shots = gallery(".");
const panel = (name: string): Panel => {
  const s = shots.find((x) => x.name === name);
  if (!s) throw new Error(`no shot "${name}" (${shots.map((x) => x.name).join(", ")})`);
  return s.out.panel;
};
const labels = (name: string) => panel(name).buttons.map((b) => b.label);
const flow = (name: string) => panel(name).tabs.flow.map(lineText).join("\n");

describe("step 0 panels", () => {
  it("welcome: short text and 🚀 On commence", () => {
    expect(panel("accueil").title).toBe("SDD DOJO");
    expect(flow("accueil")).toContain("Bienvenue au dojo");
    expect(panel("accueil").buttons[0]).toEqual({ label: "🚀 On commence", hotkey: "o", run: { tool: ["screen", "setup-prefix"] } });
  });

  it("prefix: the initials as a button, and an input field", () => {
    const p = panel("préfixe (initiales proposées)");
    expect(p.buttons[0]).toMatchObject({ label: "dp (tes initiales)", run: { tool: ["setup-plan", "--prefix", "dp"] } });
    expect(p.input?.tool).toEqual(["setup-plan", "--prefix"]);
    expect(p.input?.submit).toBe("✅ Valider");
    const none = panel("préfixe (sans nom git)");
    expect(none.input).toMatchObject({ tool: ["setup-plan", "--prefix"], submit: "✅ Valider" });
    expect(none.buttons.map((b) => b.label)).toEqual(["↩️ Retour"]);
  });

  it("setup plan: the tree, the commands, ✅ Vas-y and ✏️ Changer de préfixe", () => {
    const text = flow("plan d'installation (nouveau sandbox)");
    expect(text).toContain("sandbox/");
    expect(text).toContain("npm ci");
    expect(labels("plan d'installation (nouveau sandbox)")).toEqual(["✅ Vas-y", "✏️ Changer de préfixe"]);
  });

  it("setup result: ✓/✗ checks, the install command and « J'ai installé, revérifie »", () => {
    const p = panel("gate 00 FAIL (skill-creator manquant)");
    expect(p.tabs.flow).toContainEqual({ text: expect.stringMatching(/^\s*✗ skill-creator/), tone: "ko" });
    expect(flow("gate 00 FAIL (skill-creator manquant)")).toContain("/plugin install skill-creator");
    expect(labels("gate 00 FAIL (skill-creator manquant)")[0]).toBe("🔁 J'ai installé, revérifie");
    expect(panel("gate 00 PASS").tabs.flow).toContainEqual({ text: expect.stringMatching(/^\s*✓ sandbox/), tone: "ok" });
  });

  it("intro: three panels after the setup, ⏭ Passer l'intro on the first only", () => {
    expect(panel("gate 00 PASS").buttons.map((b) => b.run)).toEqual([{ tool: ["screen", "intro-sdd"] }]);
    expect(panel("pourquoi le SDD").buttons).toEqual([
      { label: "➡️ Suite", hotkey: "e", run: { tool: ["screen", "intro-skills"] } },
      { label: "⏭ Passer l'intro", hotkey: "n", run: { tool: ["screen", "big-picture"] } },
    ]);
    expect(panel("tes skills").buttons).toEqual([{ label: "➡️ Suite", hotkey: "e", run: { tool: ["screen", "intro-skill-creator"] } }]);
    expect(panel("skill-creator").buttons).toEqual([{ label: "➡️ Suite", hotkey: "e", run: { tool: ["screen", "big-picture"] } }]);
    expect(flow("pourquoi le SDD")).toContain("Vibe coding");
    expect(flow("tes skills")).toContain("Skills are how I like to work");
    expect(flow("skill-creator")).toContain("juger le résultat");
  });

  it("intro: no talk, deck or facilitator assumed, and no trap revealed", () => {
    const text = ["pourquoi le SDD", "tes skills", "skill-creator"].map(flow).join("\n");
    expect(text).not.toMatch(/\b(?:deck|slides?|talk|facilitat\w*|animat\w*|présentation|release|risques?)\b/i);
    expect(text).not.toContain("release-notes");
  });

  it("big picture and how it works: the short versions", () => {
    expect(flow("vue d'ensemble")).toContain("🗺");
    expect(flow("comment ça marche")).toContain("Tape-la dans le prompt");
    // The stars are said up front: the contract earns ⭐, a rule of your own ⭐⭐⭐.
    expect(flow("comment ça marche")).toMatch(/⭐ +— ton skill respecte le contrat[\s\S]*⭐⭐⭐ — il porte une règle qui vient de TOI/);
  });

  it("the app and the tickets: skippable first, one line per ticket, ➡️ Suite alone", () => {
    const rows = flow("l'app et les tickets").split("\n");
    expect(rows[0]).toContain("pas indispensable de comprendre");
    for (const t of ["T1", "T2"]) expect(rows.filter((l) => l.trim().startsWith(`${t} `))).toHaveLength(1);
    expect(rows.join("\n")).not.toMatch(/T3|boss/i);
    expect(labels("l'app et les tickets")).toEqual(["➡️ Suite"]);
    expect(panel("vue d'ensemble").buttons[0].run).toEqual({ tool: ["screen", "app-overview"] });
    expect(panel("l'app et les tickets").buttons[0].run).toEqual({ tool: ["screen", "how-it-works"] });
  });
});

describe("phase panels (step 1)", () => {
  it("brief: frame title, ①–⑤, the question line, the prompt and the status line", () => {
    const p = panel("brief");
    expect(p.title).toMatch(/^ÉTAPE 1\/\d+ · PLAN · dp-plan$/);
    expect(p.status).toMatch(/^🥋 dp │ ⚪ Plan 1\/\d+ │ ⭐ 0 │ 🏆 0$/);
    // One sentence on what the step builds, then ①–⑤, then the question line.
    expect(flow("brief")).toMatch(/^Tu construis `dp-plan` : [^\n]+\n\n① [\s\S]*⑤ [\s\S]*❓ Une question \? Tape-la dans le prompt\.$/);
    expect(flow("brief")).toContain("fais ⌘V deux fois");
    expect(flow("brief")).toContain("`/dp-plan T1`");
    expect(flow("brief")).toContain("📖 Brief");
    // The prompt's buttons come first, then an empty row, then the menu.
    const rows = panelRows(p, "flow");
    const copy = rows.findIndex((r) => r.includes("📋 Copier le prompt"));
    expect(rows[copy + 1]).toBe("");
    expect(rows[copy + 2]).toMatch(/^\[ ✅ Vérifier \]/);
    // The seed, a blank line, then the « Mes ajouts » line to replace.
    expect(p.prompt?.text.split("\n")).toHaveLength(8);
    expect(p.prompt?.text.split("\n").slice(-2)).toEqual(["", expect.stringMatching(/^<Mes ajouts :/)]);
    expect(p.prompt?.text).toContain("efface ensuite ce qu'il a écrit dans .sdd/changes/");
    expect(p.prompt?.text).toContain('"dp-plan"');
    expect(p.prompt?.file).toMatch(/\.dojo\/prompts\/step-1\.txt$/);
    expect(labels("brief")).toEqual(["✅ Vérifier", "🤔 Indice", "🛟 Sauve-moi", "📋 Copier le prompt", "📋 Voir le prompt"]);
  });

  it("brief tab: goal and contract; progress tab: attempts, stars, achievements", () => {
    const brief = panel("brief").tabs.brief.map(lineText);
    expect(brief[0]).toMatch(/^🎯 `dp-plan` /);
    expect(brief.slice(2, 4)).toEqual(["📜 Ce que le gate vérifiera", ""]);
    expect(brief.filter((l) => l.startsWith("□ "))).toHaveLength(7);
    const stats = panel("gate PASS ⭐ (premier sang, ceinture)").tabs.progress.map(lineText).join("\n");
    expect(stats).toContain("2 essais · 4 indices · étape ouverte à");
    expect(stats).toContain("🩸 Premier sang");
  });

  it("gate result: checks and judge lines, no brief above; buttons by verdict", () => {
    const text = flow("gate FAIL");
    expect(text).not.toContain("📜");
    expect(text).toMatch(/✗ contrat-7/);
    expect(labels("gate FAIL").slice(0, 3)).toEqual(["🔁 Revalider", "🤔 Indice", "🛟 Sauve-moi"]);
    expect(labels("gate PASS ⭐⭐").slice(0, 2)).toEqual(["➡️ Étape suivante", "⭐ Améliorer"]);
    expect(flow("gate PASS ⭐⭐")).toContain("👍");
  });

  it("hint, improve, progress, rescue and end each have their own Déroulement", () => {
    expect(flow("indice 3")).toMatch(/^🤔 Indice 3\/3/);
    expect(flow("améliorer pour la 3ᵉ étoile")).toContain("3ᵉ étoile");
    expect(flow("progression")).toContain("Ta progression");
    expect(flow("sauve-moi : le plan")).toContain("Sauve-moi");
    expect(labels("sauve-moi : le plan").slice(0, 2)).toEqual(["✅ Oui, sauve-moi", "↩️ Non, retour"]);
    expect(flow("sauve-moi : fait")).toContain("sauvée");
    const end = shots.find((s) => s.name === "fin du parcours")?.out.panel;
    if (end) expect(end.prompt).toBeUndefined();
  });
});

describe("the band's test fixtures", () => {
  it("are the real panels", async () => {
    const pick = (name: string) => JSON.stringify(JSON.stringify(panel(name)));
    const src = [
      "// Written by dojo/tools/panel.test.ts from the real panels (vitest -u to refresh): do not edit.",
      `export const WELCOME: string = ${pick("accueil")}`,
      `export const PREFIX: string = ${pick("préfixe (initiales proposées)")}`,
      `export const PREFIX_NO_NAME: string = ${pick("préfixe (sans nom git)")}`,
      `export const BRIEF: string = ${pick("brief")}`,
      "",
    ].join("\n");
    await expect(src).toMatchFileSnapshot("../.claude/skills/dojo-band/hooks/fixtures.ts");
  });
});

describe("the bonus panels", () => {
  const bonus = gallery(bonusContent(), 100);
  const pick = (name: string) => bonus.find((s) => s.name === name)!.out.panel;

  it("title the bonus without a position, and keep three short buttons plus the prompt", () => {
    const brief = pick("brief");
    expect(brief.title).toBe("BONUS · RETRO · dp-retro");
    expect(brief.buttons.map((b) => [b.label, b.run])).toEqual([
      ["🏁 Terminer le parcours", { tool: ["advance"] }],
      ["🤔 Indice", { tool: ["hint"] }],
      ["📜 Consigne", { tool: ["screen", "brief"] }],
      ["📋 Copier le prompt", { local: "copy" }],
      ["📋 Voir le prompt", { local: "show-prompt" }],
    ]);
    expect(brief.status).toContain("Retro bonus");
  });

  it("give the goal and what to try on the Brief tab, with no gate block", () => {
    const tab = pick("brief").tabs.brief.map(lineText);
    expect(tab[0]).toBe("🎯 ★ bonus, ton usine apprend de tes corrections.");
    expect(tab).toContain("- pas de gate ni d'étoile : essaie, garde ce qui te sert");
    expect(tab.join("\n")).not.toMatch(/gate vérifiera|□/);
  });

  it("start the Déroulement with what the step builds and end it on the retro URL", () => {
    const flow = pick("brief").tabs.flow.map(lineText);
    expect(flow[0]).toMatch(/^Tu construis `dp-retro` : /);
    expect(flow).toContain("https://github.com/mattpocock/skills/tree/main/skills/engineering/retro");
  });

  it("show the bonus as one line on the Progression tab, and the end after 🏁", () => {
    expect(pick("brief").tabs.progress.map(lineText)).toContain("▶ ★ Retro — bonus, non noté");
    expect(pick("fin du parcours (🏁)").title).toBe("FIN DU PARCOURS · dp");
  });
});

describe("every panel of steps 0, 1 and 2", () => {
  const all = [...shots, ...gallery(".", 2), ...gallery("fixtures/demo"), ...gallery(bonusContent(), 100)];
  const tabs: Tab[] = ["flow", "brief", "progress"];

  it.each(all.map((s) => [s.name, s.out.panel] as const))("%s: lines of at most 72 columns on every tab", (_, p) => {
    for (const tab of tabs) for (const row of panelRows(p, tab)) expect(columns(row), `${tab}: ${row}`).toBeLessThanOrEqual(WIDTH);
    expect(columns(p.title)).toBeLessThanOrEqual(WIDTH - 4);
  });

  it.each(all.map((s) => [s.name, s.out.panel] as const))("%s: one hotkey per button, none a tab key", (_, p) => {
    const keys = p.buttons.map((b) => b.hotkey);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k).toMatch(/^[a-z]$/);
  });
});

describe("on disk", () => {
  beforeEach(() => freshStateDir());
  const read = (): Panel => JSON.parse(readFileSync(panelFile(), "utf8"));

  it("panel writes the welcome panel when there is no journey", async () => {
    expect(await main(["panel"])).toMatch(/^panel : /);
    expect(read().title).toBe("SDD DOJO");
  });

  it("every screen command rewrites the panel, and a brief writes its prompt file", async () => {
    const sandbox = relative(dojoDir, passingDemoSandbox());
    await main(["init", "--content", "fixtures/demo", "--prefix", "dp", "--sandbox", sandbox]);
    expect(read().prompt?.text).toContain('"dp-note"');
    expect(readFileSync(promptPath(99), "utf8")).toBe(`${read().prompt!.text}\n`);
    await main(["hint"]);
    expect(read().tabs.flow.map(lineText)[0]).toMatch(/^🤔 Indice 1\/3/);
    await main(["context"]);
    expect(read().tabs.flow.map(lineText)[0]).toMatch(/^🤔 Indice 1\/3/);
    await main(["panel"]);
    expect(lineText(read().note!)).toContain("Bon retour");
  });

  it("a refused prefix keeps the panel with one line saying why", async () => {
    await main(["screen", "setup-prefix"]);
    await expect(main(["setup-plan", "--prefix", "DP-1"])).rejects.toThrow(/préfixe refusé/);
    expect(read().input).toBeDefined();
    expect(read().note).toMatchObject({ tone: "ko", text: expect.stringContaining("2 à 6 lettres") });
    expect(existsSync(promptPath(1))).toBe(false);
  });

  /** A clone of the repo in a temp folder: the new .gitignore, the tracked placeholder, a played sandbox in it. */
  function playedClone(): { outer: string; sandbox: string } {
    const outer = mkdtempSync(join(tmpdir(), "dojo-clone-"));
    const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: outer, encoding: "utf8" });
    git("init", "-q");
    writeFileSync(join(outer, ".gitignore"), readFileSync(join(dojoDir, "../.gitignore"), "utf8"));
    mkdirSync(join(outer, "sandbox"));
    writeFileSync(join(outer, "sandbox/.gitkeep"), "");
    git("add", "-A");
    git("commit", "-q", "-m", "clone");
    cpSync(passingDemoSandbox(), join(outer, "sandbox"), { recursive: true });
    return { outer, sandbox: join(outer, "sandbox") };
  }
  const outerStatus = (outer: string) => spawnSync("git", ["status", "--porcelain"], { cwd: outer, encoding: "utf8" }).stdout;

  it("reset shows what it would empty, then empties the sandbox and .dojo/ and shows the welcome", async () => {
    const { outer, sandbox } = playedClone();
    await main(["init", "--content", "fixtures/demo", "--prefix", "dp", "--sandbox", relative(dojoDir, sandbox)]);
    expect(outerStatus(outer)).toBe("");
    expect(await main(["reset"])).toContain("--yes");
    expect(existsSync(join(sandbox, "backlog/T1.md"))).toBe(true);
    const out = await main(["reset", "--yes"]);
    expect(out).toContain("Vidé");
    expect(readdirSync(sandbox)).toEqual([".gitkeep"]);
    expect(existsSync(join(process.env.DOJO_STATE_DIR!, "progress.json"))).toBe(false);
    expect(read().title).toBe("SDD DOJO");
    expect(outerStatus(outer)).toBe("");
  });

  it("reset leaves the state folder in place and empty, and puts back a deleted placeholder", async () => {
    const { outer, sandbox } = playedClone();
    await main(["init", "--content", "fixtures/demo", "--prefix", "dp", "--sandbox", relative(dojoDir, sandbox)]);
    rmSync(join(sandbox, ".gitkeep"));
    await run(["reset", "--yes"]);
    expect(readdirSync(sandbox)).toEqual([".gitkeep"]);
    expect(readdirSync(process.env.DOJO_STATE_DIR!)).toEqual([]);
    expect(outerStatus(outer)).toBe("");
    // Already at zero: nothing to empty, nothing refused.
    expect(await main(["reset"])).toContain("rien : le dojo est déjà à zéro");
  });

  it("reset never deletes a folder that is not a dojo sandbox", async () => {
    await main(["init", "--content", "fixtures/demo", "--prefix", "dp", "--sandbox", "."]);
    expect(await main(["reset", "--yes"])).toContain("pas touché");
    expect(existsSync(join(dojoDir, "tools/dojo.ts"))).toBe(true);
  });

  it("an unreadable panel is left alone on a refusal", async () => {
    writeFileSync(panelFile(), "{ not json");
    await expect(main(["setup-plan", "--prefix", "DP-1"])).rejects.toThrow();
    expect(readFileSync(panelFile(), "utf8")).toBe("{ not json");
  });
});
