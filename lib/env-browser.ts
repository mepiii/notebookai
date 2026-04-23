/**
 * purpose: Validate browser-safe public environment variables for client-side Supabase usage.
 * callers: Browser-side libraries and client auth flows.
 * deps: zod.
 * API: browserEnvSchema, BrowserEnv type, getBrowserEnv(), and browserEnv proxy.
 * side effects: Throws on invalid public environment reads.
 */
import { z } from "zod";

export const browserEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1)
});

export type BrowserEnv = z.infer<typeof browserEnvSchema>;

let cachedBrowserEnv: BrowserEnv | undefined;

export const getBrowserEnv = (): BrowserEnv =>
  (cachedBrowserEnv ??= browserEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  }));

export const browserEnv = new Proxy({} as BrowserEnv, {
  get: (_, key) => getBrowserEnv()[key as keyof BrowserEnv]
});
