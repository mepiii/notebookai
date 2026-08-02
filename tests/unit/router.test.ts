/**
 * purpose: Validate LLM provider adapters and router fallback behavior for Task 10.
 * callers: Vitest unit suite.
 * deps: vitest plus LLM router/adapters under lib/llm.
 * API: Provider mapping, adapter calls, and fallback regression coverage.
 * side effects: Mocks external SDK modules and resets env between tests.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const geminiGenerateContent = vi.fn();
const openaiResponsesCreate = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: {
      generateContent: geminiGenerateContent
    }
  }))
}));

vi.mock("openai", () => ({
  default: vi.fn().mockImplementation(() => ({
    responses: {
      create: openaiResponsesCreate
    }
  }))
}));

const validEnv = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
  SUPABASE_DB_PASSWORD: "db-password",
  REDIS_URL: "https://redis.example.com",
  GEMINI_API_KEY: "gemini-key",
  GEMINI_MODEL_ANSWER: "gemini-answer",
  GEMINI_MODEL_FAST: "gemini-fast",
  OPENAI_API_KEY: "openai-key",
  OPENAI_MODEL_ANSWER: "openai-answer",
  OPENAI_MODEL_FAST: "openai-fast",
  OPENAI_EMBEDDING_MODEL: "openai-embedding",
  LLM_ROUTER_DEFAULT: "gemini",
  LLM_FALLBACK: "openai",
  EMBEDDING_PROVIDER: "openai",
  APP_URL: "http://localhost:3000"
} as const;

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  Object.assign(process.env, validEnv);
});

afterEach(async () => {
  const { resetEnvForTests } = await import("@/lib/env");

  resetEnvForTests();

  for (const key of Object.keys(validEnv)) {
    delete process.env[key];
  }
});

describe("createGeminiProvider", () => {
  it("uses the configured Gemini model for the requested task", async () => {
    geminiGenerateContent.mockResolvedValue({ text: "gemini answer" });

    const { createGeminiProvider } = await import("@/lib/llm/gemini");
    const provider = createGeminiProvider();
    const result = await provider.generateText({
      prompt: "Summarize this.",
      task: "answer"
    });

    expect(geminiGenerateContent).toHaveBeenCalledWith({
      model: "gemini-answer",
      contents: "Summarize this."
    });
    expect(result).toEqual({ text: "gemini answer", provider: "gemini", model: "gemini-answer" });
  });
});

describe("createOpenAIProvider", () => {
  it("uses the configured OpenAI model for fast tasks", async () => {
    openaiResponsesCreate.mockResolvedValue({ output_text: "openai fast" });

    const { createOpenAIProvider } = await import("@/lib/llm/openai");
    const provider = createOpenAIProvider();
    const result = await provider.generateText({
      prompt: "Quick summary.",
      task: "fast"
    });

    expect(openaiResponsesCreate).toHaveBeenCalledWith({
      model: "openai-fast",
      input: "Quick summary."
    });
    expect(result).toEqual({ text: "openai fast", provider: "openai", model: "openai-fast" });
  });
});

describe("createLlmRouter", () => {
  it("uses the default provider first", async () => {
    geminiGenerateContent.mockResolvedValue({ text: "primary result" });

    const { createLlmRouter } = await import("@/lib/llm/router");
    const router = createLlmRouter();
    const result = await router.generateText({ prompt: "Answer this.", task: "answer" });

    expect(result.provider).toBe("gemini");
    expect(geminiGenerateContent).toHaveBeenCalledTimes(1);
    expect(openaiResponsesCreate).not.toHaveBeenCalled();
  });

  it("falls back when the primary provider throws", async () => {
    geminiGenerateContent.mockRejectedValue(new Error("gemini down"));
    openaiResponsesCreate.mockResolvedValue({ output_text: "fallback result" });

    const { createLlmRouter } = await import("@/lib/llm/router");
    const router = createLlmRouter();
    const result = await router.generateText({ prompt: "Answer this.", task: "answer" });

    expect(geminiGenerateContent).toHaveBeenCalledTimes(1);
    expect(openaiResponsesCreate).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ text: "fallback result", provider: "openai", model: "openai-answer" });
  });
});
