// Dojo statusline: `🥋 dp │ 🟠 Implement 2/5 │ ⭐ 6 │ 🏆 2`, plus a warning off Opus.
// Plain ESM with built-in imports only (no tsx), so it starts fast.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const stateDir = process.env.DOJO_STATE_DIR ?? fileURLToPath(new URL("../../.dojo", import.meta.url));
const progressFile = `${stateDir}/progress.json`;

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  // No usable input: show the line without the model check.
}

let line = "🥋 tape /dojo pour commencer";
try {
  if (existsSync(progressFile)) {
    const p = JSON.parse(readFileSync(progressFile, "utf8"));
    const s = p.summary;
    const where = s.finished ? `${s.belt} parcours terminé` : `${s.belt} ${s.title} ${s.position}`;
    line = `🥋 ${p.prefix} │ ${where} │ ⭐ ${s.stars} │ 🏆 ${s.achievements}`;
  }
} catch {
  line = "🥋 /dojo";
}

const model = String(input.model?.id ?? "");
if (model && !model.toLowerCase().includes("opus")) line += " │ ⚠ modèle ≠ Opus";
console.log(line);
