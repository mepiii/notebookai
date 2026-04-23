/**
 * purpose: Configure Next.js bootstrap defaults for NotebookAI.
 * callers: Next.js runtime and build tooling.
 * deps: next type definitions.
 * API: Exports the NextConfig object.
 * side effects: Enables typed route generation and local dev origins for browser tests.
 */
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    typedRoutes: true
  }
};

export default nextConfig;
