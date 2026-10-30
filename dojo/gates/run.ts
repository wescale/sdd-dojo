// The one gate runner (spec dojo-gates): loads a step's gate module and prints its verdict.
// Usage (from dojo/): npm run gate -- <step> <sandbox> <prefix> [--content <root>]
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { GateError, GateModule, GateResult } from "./lib/types";

const dojoDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** A content root (`.` for the real steps, `fixtures/demo` for the demo), relative to `dojo/`. */
export const contentDir = (root = ".") => resolve(dojoDir, root);

export const gateFile = (step: number, root = ".") => join(contentDir(root), "gates", `${String(step).padStart(2, "0")}.ts`);

/** Runs the step's checks. The verdict is PASS only when every check passes. */
export async function runGate(step: number, sandbox: string, prefix: string, root = "."): Promise<GateResult | GateError> {
  const file = gateFile(step, root);
  if (!existsSync(file)) return { error: `no gate module for step ${step} (${file})` };
  if (!existsSync(sandbox)) return { error: `sandbox not found: ${sandbox}` };
  try {
    const mod = (await import(pathToFileURL(file).href)) as Partial<GateModule>;
    if (typeof mod.gate !== "function") return { error: `${file} does not export gate()` };
    const checks = await mod.gate({ sandbox: resolve(sandbox), prefix });
    if (!Array.isArray(checks) || checks.length === 0) return { error: `${file} returned no checks` };
    return { step, verdict: checks.every((c) => c.ok) ? "PASS" : "FAIL", checks };
  } catch (err) {
    return { error: `gate ${step} threw: ${err instanceof Error ? err.message : String(err)}` };
  }
}

export const exitCode = (result: GateResult | GateError) => ("error" in result ? 2 : result.verdict === "PASS" ? 0 : 1);

async function main(argv: string[]): Promise<number> {
  const at = argv.indexOf("--content");
  const root = at >= 0 ? argv[at + 1] : ".";
  const [step, sandbox, prefix] = at >= 0 ? [...argv.slice(0, at), ...argv.slice(at + 2)] : argv;
  const result =
    !step || !sandbox || !prefix || !/^\d+$/.test(step)
      ? { error: "usage: run.ts <step> <sandbox> <prefix> [--content <root>]" }
      : await runGate(Number(step), sandbox, prefix, root);
  console.log(JSON.stringify(result, null, 2));
  return exitCode(result);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exit(await main(process.argv.slice(2)));
}
