/**
 * purpose: Expose lightweight health data for local and deployed NotebookAI checks.
 * callers: Ops probes, deploy checks, and manual verification.
 * deps: next/server.
 * API: GET() returns ok status plus timestamp.
 * side effects: None.
 */
import { NextResponse } from "next/server";

export const GET = async () =>
  NextResponse.json({
    ok: true,
    service: "notebookai",
    timestamp: new Date().toISOString()
  });
