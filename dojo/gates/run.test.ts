import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { exitCode, runGate } from "./run";

const here = dirname(fileURLToPath(import.meta.url));

/** A content root whose `gates/42.ts` has the given body, and an empty sandbox. */
function content(body: string) {
  const root = mkdtempSync(join(tmpdir(), "run-test-"));
  mkdirSync(join(root, "gates"));
  writeFileSync(join(root, "gates/42.ts"), body);
  mkdirSync(join(root, "sandbox"));
  return { root, sandbox: join(root, "sandbox") };
}

const gate = (checks: string) => `export const gate = ({ prefix }) => [${checks}];`;

describe("runGate", () => {
  it("passes when every check passes", async () => {
    const { root, sandbox } = content(gate(`{ id: "a", ok: true, msg: prefix }, { id: "b", ok: true, msg: "ok" }`));
    const result = await runGate(42, sandbox, "dp", root);
    expect(result).toEqual({ step: 42, verdict: "PASS", checks: [{ id: "a", ok: true, msg: "dp" }, { id: "b", ok: true, msg: "ok" }] });
    expect(exitCode(result)).toBe(0);
  });

  it("fails when one check fails", async () => {
    const { root, sandbox } = content(gate(`{ id: "a", ok: true, msg: "ok" }, { id: "b", ok: false, msg: "il manque b" }`));
    const result = await runGate(42, sandbox, "dp", root);
    expect(result).toMatchObject({ verdict: "FAIL" });
    expect(exitCode(result)).toBe(1);
  });

  it("reports a missing module as an error", async () => {
    const { root, sandbox } = content(gate(""));
    const result = await runGate(7, sandbox, "dp", root);
    expect(result).toHaveProperty("error");
    expect(exitCode(result)).toBe(2);
  });

  it("reports a throwing check as an error", async () => {
    const { root, sandbox } = content(`export const gate = () => { throw new Error("boom"); };`);
    const result = await runGate(42, sandbox, "dp", root);
    expect(result).toEqual({ error: expect.stringContaining("boom") });
    expect(exitCode(result)).toBe(2);
  });
});

describe("run.ts CLI", () => {
  it("prints the JSON and exits with the verdict's code", () => {
    const { root, sandbox } = content(gate(`{ id: "a", ok: false, msg: "non" }`));
    const cli = spawnSync("npx", ["tsx", "gates/run.ts", "42", sandbox, "dp", "--content", root], { cwd: join(here, ".."), encoding: "utf8" });
    expect(cli.status).toBe(1);
    expect(JSON.parse(cli.stdout)).toMatchObject({ step: 42, verdict: "FAIL" });
    const missing = spawnSync("npx", ["tsx", "gates/run.ts", "8", sandbox, "dp", "--content", root], { cwd: join(here, ".."), encoding: "utf8" });
    expect(missing.status).toBe(2);
    expect(JSON.parse(missing.stdout)).toHaveProperty("error");
  });
});
