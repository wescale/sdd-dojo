// Prints one line that Claude Code adds to the dojo session's context.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const stateDir = process.env.DOJO_STATE_DIR ?? fileURLToPath(new URL("../../.dojo", import.meta.url));
const progressFile = `${stateDir}/progress.json`;

const dependencies = fileURLToPath(new URL("../../node_modules", import.meta.url));

// The first Claude Code version the dojo band was played on (README: « Prérequis »).
const MIN_VERSION = "2.1.316";
const noBand = `The dojo is drawn in the band above the prompt. If the participant sees no band, tell them: « Mets Claude Code à jour (version ${MIN_VERSION} ou plus, dans un terminal : l'app de bureau n'est pas prise en charge), puis relance claude depuis dojo/. »`;

let line = `SDD Dojo session. No journey has started: the band shows the welcome panel. ${noBand}`;
try {
  if (!existsSync(dependencies)) {
    line = "SDD Dojo session. dojo/node_modules is missing, so the dojo cannot run yet: tell the participant « Lance d'abord `npm ci` dans `dojo/`, puis relance claude. »";
  } else if (existsSync(progressFile)) {
    const p = JSON.parse(readFileSync(progressFile, "utf8"));
    line = p.summary.finished
      ? `SDD Dojo session. Participant "${p.prefix}" has finished every available step; the band shows their journey. ${noBand}`
      : `SDD Dojo session. Participant "${p.prefix}" is at step ${p.current.step} (${p.summary.title}), screen "${p.current.screen}"; the band shows where they left off. ${noBand}`;
  }
} catch {
  // A broken progress file: /dojo will report it.
}
console.log(line);
