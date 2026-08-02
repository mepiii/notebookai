/**
 * purpose: Configure Playwright for NotebookAI end-to-end browser coverage.
 * callers: Playwright CLI.
 * deps: @playwright/test.
 * API: Default Playwright config export.
 * side effects: Starts local Next dev server during e2e runs.
 */
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:3100"
  },
  webServer: {
    command: "NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=test-anon-key npm run dev -- --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 120_000
  }
});
