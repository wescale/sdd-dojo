import { beforeEach, describe, expect, it, vi } from "vitest";
import { gallery, galleryText, render } from "./gallery";
import { loadSteps, SHELL_COMMAND, type Runtime } from "./content";
import { newRecord } from "./progress";
import { initProgress } from "./scoring";
import { bigPictureScreen, briefScreen, introSddScreen, introSkillCreatorScreen, introSkillsScreen, type ScreenOutput } from "./screens";
import { run } from "./dojo";
import { bonusContent, freshStateDir, passingDemoSandbox, dojoDir } from "./testkit";
import { relative } from "node:path";

const shots = gallery("fixtures/demo");
const shot = (name: string) => shots.find((s) => s.name === name)!.out;
const labels = (name: string) => shot(name).menu!.options.map((o) => o.label);

describe("demo screens", () => {
  it("match the reviewed snapshot", async () => {
    await expect(galleryText("fixtures/demo")).toMatchFileSnapshot("__snapshots__/screens-demo.txt");
  });

  it("offer the step menu on the brief, with the free-question invitation", () => {
    expect(labels("brief")).toEqual([
      "✅ J'ai terminé, valide mon étape",
      "🤔 Je suis bloqué, un indice",
      "🛟 Sauve-moi (solution de référence, ⭐ fixe)",
    ]);
    for (const { out } of shots) if (out.menu) expect(out.menu.question).toMatch(/\(…ou pose-moi une question\)$/);
  });

  it("fill the prefix and the ticket in the seed prompt", () => {
    expect(shot("brief").text).toContain('\nUtilise skill-creator pour créer un skill nommé "dp-note".\n');
    expect(shot("brief").text).not.toMatch(/\{prefix\}|\{ticket\}/);
  });

  it("offer next step and upgrade after a PASS at two stars, no pause anywhere", () => {
    expect(labels("gate PASS ⭐⭐")).toEqual(["🚀 Étape suivante", "⭐ Améliorer pour la 3ᵉ étoile"]);
    expect(labels("gate PASS ⭐⭐⭐ (forgeron)")).toEqual(["🚀 Étape suivante"]);
    for (const s of shots) expect(s.out.menu?.options.map((o) => o.label).join(" ") ?? "", s.name).not.toMatch(/Pause|Plus tard|Fermer/);
    expect(labels("gate FAIL")).toEqual(["🔁 J'ai corrigé, revalide", "🤔 Un indice", "🛟 Sauve-moi (solution de référence, ⭐ fixe)"]);
  });

  it("show checks, judge lines, stars, belt and achievements on a result", () => {
    const text = shot("gate PASS ⭐ (premier sang, ceinture)").text;
    expect(text).toMatch(/✓ contrat-1/);
    expect(text).toContain("👍");
    expect(text).not.toContain("👎");
    // What the next star misses: a ✗ line right under the stars, before what is good.
    const rows = text.split("\n");
    const starsRow = rows.findIndex((l) => l.includes("🟡 CEINTURE JAUNE"));
    expect(rows[starsRow + 1]).toMatch(/^  ✗ \S/);
    expect(starsRow + 1).toBeLessThan(rows.findIndex((l) => l.includes("👍")));
    const flow = shot("gate PASS ⭐ (premier sang, ceinture)").panel.tabs.flow;
    expect(flow).toContainEqual({ text: expect.stringContaining(rows[starsRow + 1].trim().slice(0, 20)), tone: "ko" });
    expect(text).toContain("🩸 « Premier sang »");
    expect(shot("gate PASS ⭐⭐⭐ (forgeron)").text).toContain("✨ Ta touche : « Each risk names the acceptance criterion it comes from. »");
  });

  it("show the brief again above a FAIL, then the checks", () => {
    const text = shot("gate FAIL").text;
    expect(text.indexOf("📜 Ce que le gate vérifiera")).toBeGreaterThanOrEqual(0);
    expect(text.indexOf("📜 Ce que le gate vérifiera")).toBeLessThan(text.indexOf("✗ contrat-4"));
    expect(shot("gate PASS ⭐⭐").text).not.toContain("📜 Ce que le gate vérifiera");
  });

  it("repeat hint 3 on the fourth request", () => {
    expect(shot("indice 4").text).toContain("Indice 3/3");
    expect(shot("indice 4").text.split("\n").slice(2).join("\n")).toBe(shot("indice 3").text.split("\n").slice(2).join("\n"));
  });
});

describe("end of the available steps", () => {
  beforeEach(() => freshStateDir());

  it("shows the end screen after « Étape suivante », and keeps showing it on resume", async () => {
    const sandbox = passingDemoSandbox();
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp", "--sandbox", relative(dojoDir, sandbox)]);
    await expect(run(["advance"])).rejects.toThrow(/pas encore validée/);
    await run(["rescue-apply"]);
    expect(await run(["advance"])).toMatchObject({ screen: "end" });
    expect(await run(["state"])).toMatchObject({ screen: "end" });
    expect(await run(["screen", "brief"])).toMatchObject({ screen: "end" });
  });
});

describe("step 2 screens", () => {
  const step2 = gallery(".", 2);
  const out2 = (name: string) => step2.find((s) => s.name === name)!.out;
  const step1 = gallery(".");
  const out1 = (name: string) => step1.find((s) => s.name === name)!.out;
  const TWO = "Pour ⭐⭐, rends-le fiable";
  const THREE = "Pour ⭐⭐⭐, rends-le à toi";

  it("show no Améliorer text after a ⭐ PASS, and ⭐⭐ then ⭐⭐⭐ in ⭐ Améliorer", () => {
    const result = out2("gate PASS ⭐ (premier sang, ceinture)");
    const flow = (o: typeof result) => o.panel.tabs.flow.map((l) => (typeof l === "string" ? l : l.text)).join("\n");
    for (const shown of [result.text, flow(result)]) {
      expect(shown).not.toContain(TWO);
      expect(shown).not.toContain(THREE);
    }
    expect(result.menu!.options.map((o) => o.label)).toContain("⭐ Améliorer pour la 2ᵉ étoile");
    expect(result.panel.buttons.map((b) => b.label)).toContain("⭐ Améliorer");
    const improve = out2("améliorer après ⭐").panel.tabs.flow.map((l) => (typeof l === "string" ? l : l.text)).join("\n");
    expect(improve.indexOf(TWO)).toBeGreaterThan(-1);
    expect(improve.indexOf(THREE)).toBeGreaterThan(improve.indexOf(TWO));
    expect(improve).toContain("🔄 Rejouer T1");
  });

  it("say under a FAIL or a PASS below ⭐⭐⭐ that a fixed skill reruns after 🔄 Rejouer T1", () => {
    const REPLAY = /Skill corrigé \? Clique 🔄 Rejouer T1[^]*\/dp-implement T1, et revalide\./;
    for (const name of ["gate FAIL", "gate PASS ⭐ (premier sang, ceinture)", "gate PASS ⭐⭐"]) expect(out2(name).text, name).toMatch(REPLAY);
    expect(out2("gate PASS ⭐⭐⭐ (forgeron)").text).not.toMatch(REPLAY);
    expect(out2("sauve-moi : fait").text).not.toMatch(REPLAY);
    expect(out1("gate FAIL").text).not.toMatch(REPLAY);
  });

  it("show no Améliorer text after a ⭐⭐ PASS, and only ⭐⭐⭐ in ⭐ Améliorer", () => {
    const result = out2("gate PASS ⭐⭐").text;
    expect(result).not.toContain(THREE);
    expect(result).not.toContain(TWO);
    expect(result).not.toContain("ressemble à tout le monde");
    const improve = out2("améliorer pour la 3ᵉ étoile").text;
    expect(improve).toContain(THREE);
    expect(improve).not.toContain(TWO);
  });

  it("keep step 1's wording, which has no Améliorer section", () => {
    expect(out1("gate PASS ⭐ (premier sang, ceinture)").text).not.toContain("Pour ⭐⭐");
    expect(out1("gate PASS ⭐⭐").text).toContain("ressemble à tout le monde");
    expect(out1("améliorer pour la 3ᵉ étoile").text).toContain("Pour la 3ᵉ étoile : ajoute à ton skill une règle");
    expect(step1.some((s) => s.name.startsWith("plan figé"))).toBe(false);
  });

  it("freeze the plan before the brief, then offer 🔄 Rejouer T1 on brief, menu and results", () => {
    expect(step2[0].name).toBe("plan figé : avant le commit");
    expect(out2("plan figé : avant le commit").text).toContain('git commit --allow-empty -m "dojo: plan T1"');
    expect(out2("🔄 rejouer T1 : le plan").text).toContain("notes-perso.txt");
    for (const name of ["brief", "menu (reprise)", "gate FAIL", "gate PASS ⭐⭐", "menu de l'étape validée"]) {
      expect(out2(name).panel.buttons, name).toContainEqual({ label: "🔄 Rejouer T1", hotkey: "j", run: { tool: ["replay-plan"] } });
    }
    expect(out2("menu de l'étape sauvée").panel.buttons.map((b) => b.label)).not.toContain("🔄 Rejouer T1");
  });
});

describe("step 3 screens", () => {
  const step3 = gallery(".", 3);
  const out3 = (name: string) => step3.find((s) => s.name === name)!.out;
  const step2 = gallery(".", 2);
  const out2 = (name: string) => step2.find((s) => s.name === name)!.out;

  it("freeze the implemented code before the brief, as dojo: implement T1", () => {
    expect(step3[0].name).toBe("code figé : avant le commit");
    const freeze = out3("code figé : avant le commit");
    expect(freeze.text).toContain('git commit --allow-empty -m "dojo: implement T1"');
    expect(freeze.text).toContain("Je commite ton code tel quel : c'est la base de la revue. 🔄 Rejouer T1 y revient.");
    expect(freeze.text).toContain("🔄 Rejouer T1 y revient.");
    expect(freeze.menu!.options[0].description).toBe("Je commite ton code : c'est la base de la revue");
    expect(out2("plan figé : avant le commit").text).toContain('git commit --allow-empty -m "dojo: plan T1"');
  });

  it("say what a replay drops and keeps: the review and its fixes go, the factory stays", () => {
    const replay = out3("🔄 rejouer T1 : le code").text;
    expect(replay).toContain("je remets ton sandbox au code implémenté");
    expect(replay).toContain("review.md et les corrections disparaissent ; ton usine (skill, agents) reste");
    expect(replay).toContain("notes-perso.txt");
    expect(out2("🔄 rejouer T1 : le plan").text).toContain("je remets ton sandbox au plan");
  });

  it("say under a FAIL or a PASS below ⭐⭐⭐ to replay, then run /dp-review T1", () => {
    const REPLAY = /Skill corrigé \? Clique 🔄 Rejouer T1 : la revue et ses corrections partent, le code revient au commit « dojo: implement T1 », ton usine reste\. Puis session neuve, \/dp-review T1, et revalide\./;
    for (const name of ["gate FAIL", "gate PASS ⭐ (premier sang, ceinture)", "gate PASS ⭐⭐"]) expect(out3(name).text, name).toMatch(REPLAY);
    expect(out3("gate PASS ⭐⭐⭐ (forgeron)").text).not.toMatch(REPLAY);
    expect(out2("gate FAIL").text).toMatch(/le code revient au plan, ton skill reste\. Puis session neuve, \/dp-implement T1/);
  });

  it("show the ⭐⭐ text with its why in ⭐ Améliorer, not on the ⭐ result", () => {
    const WHY = "Une revue se lance souvent dans la session même qui vient d'implémenter";
    expect(out3("gate PASS ⭐ (premier sang, ceinture)").text).not.toContain(WHY);
    expect(out3("améliorer après ⭐").text).toContain(WHY);
  });
});

describe("a bonus step after the demo", () => {
  beforeEach(() => freshStateDir());
  const content = bonusContent();
  const bonus = gallery(content, 100);
  const pic = (name: string) => bonus.find((s) => s.name === name)!.out;

  it("shows its brief with no gate block and the bonus menu only", () => {
    const brief = pic("brief");
    expect(brief.text).toMatch(/^.*\n ★ BONUS — RETRO/);
    expect(brief.text).not.toContain("Ce que le gate vérifiera");
    expect(brief.text).toContain('"dp-retro"');
    expect(brief.menu!.options.map((o) => [o.label, o.action])).toEqual([
      ["🏁 Terminer le parcours", "advance"],
      ["🤔 Un indice", "hint"],
      ["📜 Revoir la consigne", "brief"],
    ]);
    for (const { out } of bonus) expect(out.menu?.options.map((o) => o.label).join(" ") ?? "").not.toMatch(/Vérifier|valide|Sauve-moi/);
  });

  it("lists the bonus apart in the progression, and leaves it off the score card", () => {
    expect(pic("progression").text).toContain("▶ ★ Retro — bonus, non noté");
    const end = pic("fin du parcours (🏁)").text;
    expect(end).toContain("FIN DU PARCOURS");
    expect(end).toContain("Note");
    expect(end).not.toContain("Retro");
  });

  it("refuses /dojo gate before any agent, and a rescue, then 🏁 ends the journey", async () => {
    const sandbox = passingDemoSandbox();
    await run(["init", "--content", content, "--prefix", "dp", "--sandbox", relative(dojoDir, sandbox)]);
    await run(["rescue-apply"]);
    expect(await run(["advance"])).toMatchObject({ screen: "brief" });
    await expect(run(["context", "--gate"])).rejects.toThrow(/le bonus n'est pas vérifié/);
    expect(await run(["context"])).toMatchObject({ step: 100, skill: "dp-retro" });
    await expect(run(["record-gate", "--stdin"])).rejects.toThrow(/le bonus n'est pas vérifié/);
    await expect(run(["rescue-plan"])).rejects.toThrow(/le bonus n'est pas vérifié/);
    expect(await run(["hint"])).toMatchObject({ screen: "menu" });
    expect(await run(["advance"])).toMatchObject({ screen: "end" });
    expect(await run(["state"])).toMatchObject({ screen: "end" });
  });
});

describe("Docker mode", () => {
  beforeEach(() => freshStateDir());
  const NOW = "2026-10-30T10:00:00.000Z";
  /** Every line of a screen and of its band panel, strings of the panel flattened. */
  const linesOf = (out: ScreenOutput) => {
    const strings = (v: unknown): string[] =>
      typeof v === "string" ? v.split("\n") : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];
    return [...render(out).split("\n"), ...strings(out.panel)];
  };
  const screens = (runtime: Runtime) => {
    const steps = loadSteps(".", runtime);
    const p = initProgress({ prefix: "dp", sandboxPath: "../sandbox", contentRoot: ".", now: NOW }, steps);
    p.steps[0] = { ...newRecord(), status: "passed", attempts: 1 };
    p.current = { step: 1, screen: "brief" };
    p.steps[1] = { ...newRecord(), openedAt: NOW };
    return { "big picture": linesOf(bigPictureScreen(steps)), "step 1 brief": linesOf(briefScreen(p, steps)) };
  };
  const host = screens("host");
  const docker = screens("docker");

  it.each(Object.keys(host) as (keyof typeof host)[])("the %s differs from host mode only on the terminal lines", (name) => {
    const hostOnly = host[name].filter((l) => !docker[name].includes(l));
    const dockerOnly = docker[name].filter((l) => !host[name].includes(l));
    expect(dockerOnly.length).toBeGreaterThan(0);
    for (const l of dockerOnly) expect(l).toContain(SHELL_COMMAND);
    for (const l of hostOnly) expect(l).toContain("cd sandbox && claude");
    // Everything else is the same, in the same order.
    expect(docker[name].filter((l) => !dockerOnly.includes(l))).toEqual(host[name].filter((l) => !hostOnly.includes(l)));
  });

  it("tells dojo-facilitator through the context, in Docker mode only", async () => {
    await run(["init", "--content", "fixtures/demo", "--prefix", "dp"]);
    expect(await run(["context"])).not.toHaveProperty("runtime");
    vi.stubEnv("DOJO_RUNTIME", "docker");
    try {
      expect(await run(["context"])).toMatchObject({ runtime: "docker" });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("draws the intro panels the same in both modes (no {shell} in them)", () => {
    const intro = (runtime: Runtime) => {
      const steps = loadSteps(".", runtime);
      return [introSddScreen(steps), introSkillsScreen(steps), introSkillCreatorScreen(steps)].map(linesOf);
    };
    expect(intro("docker")).toEqual(intro("host"));
  });

  it("gives the shell command before cd sandbox && claude in the step 1 brief", () => {
    expect(docker["step 1 brief"].join("\n")).toContain(`Ouvre le terminal 2 : \`${SHELL_COMMAND}\`, puis \`cd sandbox && claude\``);
  });
});
