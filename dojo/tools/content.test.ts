import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ContentError, fill, parseRubric, parseStep } from "./content";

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

describe("parseRubric", () => {
  it("requires both sections", () => {
    expect(() => parseRubric("## Qualité\n- a\n", "rubrics/99.md")).toThrow(/rubrics\/99\.md: missing section ## Touche perso/);
  });
});
