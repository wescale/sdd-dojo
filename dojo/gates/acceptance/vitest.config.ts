import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Runs the hidden acceptance suites against a participant sandbox:
//   SANDBOX_PATH=../sandbox npx vitest run --config gates/acceptance/vitest.config.ts t1

const here = dirname(fileURLToPath(import.meta.url));

const sandboxPath = process.env.SANDBOX_PATH;
if (!sandboxPath) {
  throw new Error("SANDBOX_PATH is not set (expected the path of a Catalog sandbox)");
}
const appFile = resolve(sandboxPath, "src/app.ts");
if (!existsSync(appFile)) {
  throw new Error(`Cannot build app: ${appFile} not found (is SANDBOX_PATH a Catalog sandbox?)`);
}

export default defineConfig({
  root: here,
  resolve: {
    alias: { "@sandbox/app": appFile },
  },
  test: {
    include: ["*.acceptance.test.ts"],
  },
});
