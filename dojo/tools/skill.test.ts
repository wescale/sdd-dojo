import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gallery } from "./gallery";
import { dojoDir } from "./testkit";

const skill = readFileSync(join(dojoDir, ".claude/skills/dojo/SKILL.md"), "utf8");

describe("the /dojo skill", () => {
  it("has exactly five entries: /dojo, /dojo gate, /dojo compare, /dojo check, /dojo doctor", () => {
    const entries = [...skill.matchAll(/^## `(\/dojo[^`]*)`/gm)].map((m) => m[1]);
    expect(entries).toEqual(["/dojo", "/dojo gate", "/dojo compare", "/dojo check", "/dojo doctor"]);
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

describe("dojo-gate agent", () => {
  const agent = readFileSync(join(dojoDir, ".claude/agents/dojo-gate.md"), "utf8");

  it("reads the sessions through the dojo tool, with the skill and the window", () => {
    expect(agent).toContain("npx tsx tools/dojo.ts sessions --sandbox <sandboxPath> --skill <skill> --since <since>");
    expect(agent).toContain('"skill": "<p>-<skill>", "since": "<iso>"');
    expect(agent).toMatch(/Never read the session files yourself/);
  });

  it("counts a touch only when asked, and falls back without sessions", () => {
    expect(agent).toMatch(/among at least two options offered/);
    expect(agent).toMatch(/a bare « oui »/);
    expect(agent).toMatch(/an `## Améliorer` text or a hint/);
    expect(agent).toMatch(/With `no session`, or when the command is denied, fails or prints something you cannot\s+use/);
    expect(agent).toMatch(/never mention the failure/);
    expect(agent).toMatch(/names the message that asked for it/);
    expect(agent).toMatch(/the rule must come from them/);
  });
});
