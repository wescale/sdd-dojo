import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ContentError, fill, fillRuntime, parseRubric, parseStep, runtimeFromEnv, SHELL_COMMAND } from "./content";
import { columns, WIDTH } from "./panel";

const dojo = join(dirname(fileURLToPath(import.meta.url)), "..");
const demoFile = join(dojo, "fixtures/demo/steps/99-demo.md");
const demo = readFileSync(demoFile, "utf8");

/** Every `<root>/<kind>/*.md` of the real content and of every fixture. */
function files(kind: "steps" | "rubrics"): string[] {
  const roots = [dojo, ...readdirSync(join(dojo, "fixtures")).map((f) => join(dojo, "fixtures", f))];
  return roots.flatMap((root) => {
    const dir = join(root, kind);
    return existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith(".md")).map((n) => join(dir, n)) : [];
  });
}

describe("content files", () => {
  it.each(files("steps"))("step file %s parses", (file) => {
    expect(() => parseStep(readFileSync(file, "utf8"), file)).not.toThrow();
  });

  it.each(files("rubrics"))("rubric %s parses", (file) => {
    expect(() => parseRubric(readFileSync(file, "utf8"), file)).not.toThrow();
  });
});

describe("parseStep", () => {
  it("reads the demo step", () => {
    const step = parseStep(demo, demoFile);
    expect(step).toMatchObject({ step: 99, title: "Note", belt: "🟡", minutes: 5, ticket: "T1", skill: "note", bonus: false });
    expect(step.contrat).toHaveLength(4);
    expect(step.prompt).toMatch(/^Utilise skill-creator/);
    expect(step.hints).toHaveLength(3);
  });

  it("names the file and the missing hint", () => {
    const twoHints = demo.replace(/### Indice 3[\s\S]*$/, "");
    expect(() => parseStep(twoHints, "steps/99-demo.md")).toThrow(ContentError);
    expect(() => parseStep(twoHints, "steps/99-demo.md")).toThrow(/steps\/99-demo\.md: .*## Indices has 2 ### Indice subsection\(s\), expected 3/);
  });

  it("reports a missing section, a prompt without a fence and a wrong file name", () => {
    const broken = demo.replace("## Objectif", "## Goal").replace(/```text\n|```\n/g, "");
    expect(() => parseStep(broken, "steps/12-demo.md")).toThrow(
      "steps/12-demo.md: file name should start with 99-; missing section ## Objectif; ## Prompt has no fenced block",
    );
  });

  it("fills the prefix and the ticket", () => {
    const step = parseStep(demo, demoFile);
    expect(fill(step.prompt, "dp", step)).toContain('un skill nommé "dp-note"');
    expect(fill(step.prompt, "dp", step)).toContain("(par ex. T1)");
  });
});

describe("bonus step", () => {
  const retroFile = join(dojo, "steps/06-retro.md");
  const retro = readFileSync(retroFile, "utf8");

  it("parses without a Contrat, its band Brief a goal line and what to try", () => {
    const step = parseStep(retro, retroFile);
    expect(step).toMatchObject({ step: 6, title: "Retro", belt: "★", skill: "retro", ticket: null, bonus: true, contrat: [], ameliorer: null });
    expect(step.band!.goal).toMatch(/^Objectif : ★ bonus/);
    expect(step.band!.flow[0]).toMatch(/^Tu construis `\{prefix\}-retro` : /);
    expect(step.band!.flow[step.band!.flow.length - 1]).toBe("https://github.com/mattpocock/skills/tree/main/skills/engineering/retro");
  });

  it("still parses with a goal line alone in its band Brief", () => {
    const goalOnly = retro.replace(/\n- .*(?=\n)/g, "");
    expect(parseStep(goalOnly, retroFile).band!.contract).toEqual([]);
  });

  it("asks a step without bonus for its Contrat and its band contract", () => {
    const notBonus = retro.replace("bonus: true\n", "");
    expect(() => parseStep(notBonus, retroFile)).toThrow(/missing section ## Contrat/);
    expect(() => parseStep(demo.replace(/## Contrat[\s\S]*?(?=## Prompt)/, ""), demoFile)).toThrow(/missing section ## Contrat/);
  });

  it("seeds a retro that runs on demand and applies nothing on its own", () => {
    const { prompt, hints } = parseStep(retro, retroFile);
    expect(prompt).toContain('"{prefix}-retro"');
    expect(prompt).toContain("disable-model-invocation: true");
    expect(prompt).toContain("rien n'est appliqué avant mon choix");
    expect(prompt).toMatch(/<Mes ajouts : .*>$/);
    expect(hints.join("\n")).not.toMatch(/\{prefix\}-(plan|implement|review|archive)/);
  });
});

describe("setup step", () => {
  const setup = [
    "---",
    "step: 0",
    "kind: setup",
    "title: Installation",
    "belt: ⚪",
    "minutes: 5",
    "---",
    "",
    "## Bienvenue",
    "Salut.",
    "",
    "## Installation",
    "Voici ce que je vais faire.",
    "",
    "## Vue d'ensemble",
    "plan → implement",
    "",
    "## Comment ça marche",
    "Aucune commande à retenir.",
    "",
    "## Bandeau",
    "",
    "### Bienvenue",
    "",
    "Salut, court.",
    "",
    "### Vue d'ensemble",
    "plan, court",
    "### Comment ça marche",
    "boutons",
    "",
    "### L'app et les tickets",
    "T1, T2",
    "",
    "### Pourquoi le SDD",
    "intention",
    "",
    "### Tes skills",
    "ta façon",
    "",
    "### skill-creator",
    "il t'interroge",
    "",
  ].join("\n");

  it("parses its four sections, without Contrat, Prompt or Indices", () => {
    const step = parseStep(setup, "steps/00-setup.md");
    expect(step).toMatchObject({ step: 0, kind: "setup", title: "Installation", belt: "⚪", contrat: [], prompt: "" });
    expect(step.setup).toEqual({
      bienvenue: "Salut.",
      installation: "Voici ce que je vais faire.",
      vueEnsemble: "plan → implement",
      commentCaMarche: "Aucune commande à retenir.",
      band: { bienvenue: ["Salut, court."], vueEnsemble: ["plan, court"], commentCaMarche: ["boutons"], appTickets: ["T1, T2"], intro: { sdd: ["intention"], skills: ["ta façon"], skillCreator: ["il t'interroge"] } },
    });
  });

  it("reports a missing ### of ## Bandeau", () => {
    expect(() => parseStep(setup.replace("### Vue d'ensemble", "### Vue"), "steps/00-setup.md")).toThrow("steps/00-setup.md: ## Bandeau has no ### Vue d'ensemble");
  });

  it("reports a missing ### L'app et les tickets", () => {
    expect(() => parseStep(setup.replace("### L'app et les tickets", "### L'app"), "steps/00-setup.md")).toThrow("steps/00-setup.md: ## Bandeau has no ### L'app et les tickets");
  });

  it("reports a missing ### Tes skills", () => {
    expect(() => parseStep(setup.replace("### Tes skills", "### Skills"), "steps/00-setup.md")).toThrow("steps/00-setup.md: ## Bandeau has no ### Tes skills");
  });

  it("reports a missing Vue d'ensemble", () => {
    expect(() => parseStep(setup.replace("## Vue d'ensemble", "## Vue"), "steps/00-setup.md")).toThrow("steps/00-setup.md: missing section ## Vue d'ensemble");
  });

  it("reads a phase step as kind phase", () => {
    expect(parseStep(demo, demoFile)).toMatchObject({ kind: "phase", setup: null });
  });

  it("reads a phase step's ## Bandeau: the ①–⑤ lines, the goal and the contract", () => {
    const { band } = parseStep(demo, demoFile);
    expect(band!.flow[0]).toMatch(/^① /);
    expect(band!.flow.at(-1)).toMatch(/^⑤ /);
    expect(band!.goal).toMatch(/^Objectif : /);
    expect(band!.contract).toHaveLength(4);
  });

  it("requires ## Bandeau in a phase step", () => {
    expect(() => parseStep(demo.replace("## Bandeau", "## Band"), demoFile)).toThrow(/missing section ## Bandeau/);
  });
});

describe("Améliorer and freeze", () => {
  const step1 = join(dojo, "steps/01-plan.md");
  const step2 = join(dojo, "steps/02-implement.md");

  it("reads step 2: frozen, with the ⭐⭐ and ⭐⭐⭐ texts", () => {
    const step = parseStep(readFileSync(step2, "utf8"), step2);
    expect(step).toMatchObject({ step: 2, title: "Implement", ticket: "T1", skill: "implement", freeze: true });
    expect(step.ameliorer!.two.join("\n")).toContain("[OPEN]");
    expect(step.ameliorer!.three.join("\n")).toContain("## Deviations");
  });

  it("leaves step 1 as it was: no Améliorer, no freeze", () => {
    expect(parseStep(readFileSync(step1, "utf8"), step1)).toMatchObject({ freeze: false, ameliorer: null });
  });

  it("names the missing ### ⭐⭐⭐ of an Améliorer section", () => {
    const only2 = `${demo}\n## Améliorer\n\n### ⭐⭐\n\nFais mieux.\n`;
    expect(() => parseStep(only2, demoFile)).toThrow(/99-demo\.md: ## Améliorer has no ### ⭐⭐⭐/);
  });

  it("refuses a freeze that is not a boolean", () => {
    expect(() => parseStep(demo.replace("ticket: T1", "ticket: T1\nfreeze: yes"), demoFile)).toThrow(/freeze "yes" is neither true nor false/);
  });

  it.each(files("steps"))("the Améliorer texts of %s keep each paragraph and item on one line (the band wraps them)", (file) => {
    const step = parseStep(readFileSync(file, "utf8"), file);
    const texts = step.ameliorer ? [...step.ameliorer.two, ...step.ameliorer.three] : [];
    expect(texts.filter((l) => /^\s+\S/.test(l))).toEqual([]);
  });
});

describe("the setup step's band", () => {
  const setups = files("steps")
    .map((file) => ({ file, band: parseStep(readFileSync(file, "utf8"), file).setup?.band }))
    .filter((s) => s.band);

  it("exists in the real content", () => {
    expect(setups.some((s) => s.file.startsWith(join(dojo, "steps")))).toBe(true);
  });

  it.each(setups)("every band line of $file fits the band", ({ band }) => {
    const { intro, ...rest } = band!;
    const long = [...Object.values(rest), ...Object.values(intro)].flat().filter((l) => columns(l) > WIDTH);
    expect(long).toEqual([]);
  });

  it.each(setups)("the app-and-tickets text of $file reveals no planted trap", ({ band }) => {
    // Whole words, so « TypeScript » is fine while `scripts/release-notes.ts` is not.
    expect(band!.appTickets.join("\n")).not.toMatch(/\b(?:release|scripts?|risques?|currentversion)\b/i);
  });
});

describe("runtime placeholders", () => {
  const text = ["Terminal 2 : {shell}`cd sandbox && claude`", "   └──┘", "   {shell-line}", "", "fin"].join("\n");

  it("reads the runtime from DOJO_RUNTIME", () => {
    expect(runtimeFromEnv({ DOJO_RUNTIME: "docker" })).toBe("docker");
    expect(runtimeFromEnv({})).toBe("host");
    expect(runtimeFromEnv({ DOJO_RUNTIME: "other" })).toBe("host");
  });

  it("vanish in host mode, the placeholder-only line with them", () => {
    expect(fillRuntime(text, "host")).toBe(["Terminal 2 : `cd sandbox && claude`", "   └──┘", "", "fin"].join("\n"));
  });

  it("give the shell command in Docker mode", () => {
    expect(fillRuntime(text, "docker")).toBe(
      [
        `Terminal 2 : \`${SHELL_COMMAND}\`, puis \`cd sandbox && claude\``,
        "   └──┘",
        `   🐳 Chaque terminal : \`${SHELL_COMMAND}\` depuis le dossier cloné`,
        "",
        "fin",
      ].join("\n"),
    );
  });

  it("keep blank lines that held no placeholder", () => {
    expect(fillRuntime("a\n\nb", "host")).toBe("a\n\nb");
  });

  it.each(files("steps"))("are all filled in %s, in both modes", (file) => {
    for (const runtime of ["host", "docker"] as const) {
      expect(JSON.stringify(parseStep(readFileSync(file, "utf8"), file, runtime))).not.toMatch(/\{shell(-line)?\}/);
    }
  });
});

describe("parseRubric", () => {
  it("requires both sections", () => {
    expect(() => parseRubric("## Qualité\n- a\n", "rubrics/99.md")).toThrow(/rubrics\/99\.md: missing section ## Touche perso/);
  });
});

describe("freezePhase", () => {
  it("names the skill of the step before a freeze step", async () => {
    const { loadSteps, freezePhase } = await import("./content");
    const steps = loadSteps(".");
    expect(freezePhase(steps, 2)).toBe("plan");
    expect(freezePhase(steps, 3)).toBe("implement");
    expect(freezePhase(steps, 4)).toBe("review");
    expect(steps.find((s) => s.step === 3)).toMatchObject({ title: "Review", skill: "review", ticket: "T1", freeze: true });
  });
});
