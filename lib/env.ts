/**
 * purpose: Validate NotebookAI server runtime environment variables on demand.
 * callers: App routes, server libraries, and worker bootstrap.
 * deps: server-only, zod.
 * API: envSchema, Env type, getEnv(), and lazy env proxy.
 * side effects: Throws on invalid server environment reads.
 */
import "server-only";
import { z } from "zod";

export const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_DB_PASSWORD: z.string().min(1),
  REDIS_URL: z.string().url(),
  GEMINI_API_KEY: z.string().min(1),
  GEMINI_MODEL_ANSWER: z.string().min(1),
  GEMINI_MODEL_FAST: z.string().min(1),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL_ANSWER: z.string().min(1),
  OPENAI_MODEL_FAST: z.string().min(1),
  OPENAI_EMBEDDING_MODEL: z.string().min(1),
  LLM_ROUTER_DEFAULT: z.enum(["gemini", "openai"]),
  LLM_FALLBACK: z.enum(["gemini", "openai"]),
  EMBEDDING_PROVIDER: z.enum(["openai", "gemini"]),
  APP_URL: z.string().url()
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | undefined;

export const getEnv = (): Env => (cachedEnv ??= envSchema.parse(process.env));

export const env = new Proxy({} as Env, {
  get: (_, key) => getEnv()[key as keyof Env]
});

export const resetEnvForTests = (): void => {
  cachedEnv = undefined;
};
