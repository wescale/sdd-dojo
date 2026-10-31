import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gallery } from "./gallery";
import { dojoDir } from "./testkit";

const skill = readFileSync(join(dojoDir, ".claude/skills/dojo/SKILL.md"), "utf8");
/** The action names in the first column of the skill's action table. */
const table = new Set(
  [...skill.matchAll(/^\| (`[^|]+`(?: \/ `[^|]+`)*) \|/gm)].flatMap((m) => [...m[1].matchAll(/`([^`:]+)(?::<\w+>)?`/g)].map((a) => a[1])),
);

describe("the /dojo skill", () => {
  it("maps every action the tool's menus emit", () => {
    const emitted = new Set(
      [".", "fixtures/demo"].flatMap((root) => gallery(root).flatMap(({ out }) => out.menu?.options.map((o) => o.action.split(":")[0]) ?? [])),
    );
    expect(emitted.size).toBeGreaterThan(10);
    expect([...emitted].filter((a) => !table.has(a))).toEqual([]);
  });
});
