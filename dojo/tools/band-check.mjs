// `npm run band:check`: the dojo-band mod's checks (authoring only, not for participants).
// 1. claude plugin validate  2. type-check against this Claude Code build's API types
// 3. claude plugin test (hooks/*.test.tsx)
// The API types come from the mod's laid types when the engine wrote them, else from the newest
// plugin-authoring skill this machine unpacked for the installed Claude Code version.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dojo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mod = join(dojo, ".claude/skills/dojo-band");

function step(title, cmd, args) {
  console.log(`\n▶ ${title}`);
  const r = spawnSync(cmd, args, { cwd: dojo, stdio: "inherit" });
  if (r.status !== 0) {
    console.error(`✗ ${title} failed`);
    process.exit(r.status ?? 1);
  }
}

function apiTypes() {
  const laid = join(mod, ".claude-plugin/types/claude-code/index.d.ts");
  if (existsSync(laid)) return laid;
  const version = spawnSync("claude", ["--version"], { encoding: "utf8" }).stdout.trim().split(/\s/)[0];
  const roots = [...new Set(["/tmp", "/private/tmp", tmpdir()])].flatMap((t) => {
    try {
      return readdirSync(t).filter((d) => d.startsWith("claude-")).map((d) => join(t, d, "bundled-skills", version));
    } catch {
      return [];
    }
  });
  const found = roots
    .filter((r) => existsSync(r))
    .flatMap((r) => readdirSync(r).map((h) => join(r, h, "plugin-authoring/types/claude-code.d.ts")))
    .filter((f) => existsSync(f))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  return found[0] ?? null;
}

step("claude plugin validate", "claude", ["plugin", "validate", mod]);

const types = apiTypes();
if (!types) {
  console.error("✗ no Claude Code API types found: run claude once with the mod loaded (claude --plugin-dir .claude/skills/dojo-band), then retry");
  process.exit(1);
}
const config = join(mkdtempSync(join(tmpdir(), "band-check-")), "tsconfig.json");
writeFileSync(
  config,
  JSON.stringify({
    compilerOptions: {
      target: "es2023",
      lib: ["es2023"],
      types: [],
      module: "esnext",
      moduleResolution: "bundler",
      strict: true,
      noUncheckedIndexedAccess: true,
      noEmit: true,
      skipLibCheck: true,
      jsx: "react",
      jsxFactory: "h",
      jsxFragmentFactory: "Fragment",
    },
    files: [types],
    include: [join(mod, "hooks"), join(mod, "types")],
  }),
);
step(`type-check (${types})`, "npx", ["tsc", "-p", config]);
step("claude plugin test", "claude", ["plugin", "test", mod]);
console.log("\n✓ band checks passed");
