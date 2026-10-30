import { beforeEach, describe, expect, it } from "vitest";
import { gallery, galleryText } from "./gallery";
import { run } from "./dojo";
import { freshStateDir, passingDemoSandbox, dojoDir } from "./testkit";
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
      "📋 Ma progression",
    ]);
    for (const { out } of shots) if (out.menu) expect(out.menu.question).toMatch(/\(…ou pose-moi une question\)$/);
  });

  it("fill the prefix and the ticket in the seed prompt", () => {
    expect(shot("brief").text).toContain('\nUtilise skill-creator pour créer un skill nommé "dp-note".\n');
    expect(shot("brief").text).not.toMatch(/\{prefix\}|\{ticket\}/);
  });

  it("offer next step, upgrade and pause after a PASS at two stars", () => {
    expect(labels("gate PASS ⭐⭐")).toEqual(["🚀 Étape suivante", "⭐ Améliorer pour la 3ᵉ étoile", "☕ Pause"]);
    expect(labels("gate PASS ⭐⭐⭐ (forgeron)")).toEqual(["🚀 Étape suivante", "☕ Pause"]);
    expect(labels("gate FAIL")).toEqual(["🔁 J'ai corrigé, revalide", "🤔 Un indice", "🛟 Sauve-moi (solution de référence, ⭐ fixe)"]);
  });

  it("show checks, judge lines, stars, belt and achievements on a result", () => {
    const text = shot("gate PASS ⭐ (premier sang, ceinture)").text;
    expect(text).toMatch(/✓ contrat-1/);
    expect(text).toContain("👍");
    expect(text).toContain("👎");
    expect(text).toContain("🟡 CEINTURE JAUNE");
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
