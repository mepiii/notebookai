/**
 * purpose: Configure Vitest module resolution for the NotebookAI app.
 * callers: Vitest CLI.
 * deps: vitest/config, node:path, node:url.
 * API: Default Vitest config export.
 * side effects: None.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx", "tests/integration/**/*.test.ts", "tests/integration/**/*.test.tsx"],
    exclude: ["tests/e2e/**", ".claude/**", "node_modules/**"]
  },
  resolve: {
    alias: {
      "@": rootDir,
      "server-only": path.resolve(rootDir, "tests/unit/server-only.stub.ts")
    }
  }
});
