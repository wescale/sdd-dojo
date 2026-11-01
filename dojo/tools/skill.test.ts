import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gallery } from "./gallery";
import { dojoDir } from "./testkit";

const skill = readFileSync(join(dojoDir, ".claude/skills/dojo/SKILL.md"), "utf8");

describe("the /dojo skill", () => {
  it("has exactly three entries: /dojo, /dojo gate, /dojo compare", () => {
    const entries = [...skill.matchAll(/^## `(\/dojo[^`]*)`/gm)].map((m) => m[1]);
    expect(entries).toEqual(["/dojo", "/dojo gate", "/dojo compare"]);
  });

  it("never asks a question dialog and never prints a screen", () => {
    expect(skill).not.toMatch(/AskUserQuestion/);
    expect(skill).not.toMatch(/§MENU|```text/);
  });

  it("covers the only actions the band sends to the conductor", () => {
    const sent = new Set(
      [".", "fixtures/demo"].flatMap((root) =>
        gallery(root).flatMap(({ out }) => out.panel.buttons.flatMap((b) => ("conductor" in b.run ? [b.run.conductor] : []))),
      ),
    );
    expect([...sent].sort()).toEqual(["compare", "gate"]);
  });
});
