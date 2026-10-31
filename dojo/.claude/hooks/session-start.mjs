// Prints one line that Claude Code adds to the dojo session's context.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const stateDir = process.env.DOJO_STATE_DIR ?? fileURLToPath(new URL("../../.dojo", import.meta.url));
const progressFile = `${stateDir}/progress.json`;

const dependencies = fileURLToPath(new URL("../../node_modules", import.meta.url));

let line = "SDD Dojo session. No journey has started: tell the participant to type /dojo.";
try {
  if (!existsSync(dependencies)) {
    line = "SDD Dojo session. dojo/node_modules is missing, so /dojo cannot run yet: tell the participant « Lance d'abord `npm ci` dans `dojo/`, puis tape /dojo. »";
  } else if (existsSync(progressFile)) {
    const p = JSON.parse(readFileSync(progressFile, "utf8"));
    line = p.summary.finished
      ? `SDD Dojo session. Participant "${p.prefix}" has finished every available step. Tell them to type /dojo to see their journey.`
      : `SDD Dojo session. Participant "${p.prefix}" is at step ${p.current.step} (${p.summary.title}), screen "${p.current.screen}". Tell them to type /dojo to resume.`;
  }
} catch {
  // A broken progress file: /dojo will report it.
}
console.log(line);
