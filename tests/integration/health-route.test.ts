/**
 * purpose: Verify health route returns deploy-safe service status.
 * callers: Vitest integration suite.
 * deps: vitest and health route module.
 * API: Exercises GET /api/health behavior.
 * side effects: None.
 */
import { describe, expect, it } from "vitest";

describe("health API", () => {
  it("returns ok service payload", async () => {
    const { GET } = await import("@/app/api/health/route");

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      ok: true,
      service: "notebookai",
      timestamp: expect.any(String)
    });
  });
});
