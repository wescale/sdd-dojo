import { defineConfig } from "vitest/config";

// The dojo's own unit tests. The hidden acceptance suites run against a sandbox with their own
// config (`npm run acceptance`), and the reference states hold the sandbox app's tests.
export default defineConfig({
  test: {
    include: ["gates/**/*.test.ts", "tools/**/*.test.ts", "evals/**/*.test.ts", "solutions/tools/**/*.test.ts"],
    exclude: ["**/node_modules/**", "gates/acceptance/**"],
  },
});
