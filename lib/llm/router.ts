/**
 * purpose: Route text-generation requests to the configured primary provider with fallback on failure.
 * callers: Future chat orchestration modules and provider-level tests.
 * deps: env, Gemini/OpenAI adapters, shared provider types.
 * API: createLlmRouter() -> LlmProvider.
 * side effects: Performs outbound provider requests through primary or fallback adapters.
 */
import { env } from "@/lib/env";
import { createGeminiProvider } from "@/lib/llm/gemini";
import { createOpenAIProvider } from "@/lib/llm/openai";
import type { GenerateTextInput, GenerateTextResult, LlmProvider } from "@/lib/llm/types";
import type { ProviderName } from "@/lib/types";

const createProviders = (): Record<ProviderName, LlmProvider> => ({
  gemini: createGeminiProvider(),
  openai: createOpenAIProvider()
});

export const createLlmRouter = (): LlmProvider => {
  const providers = createProviders();
  const primary = providers[env.LLM_ROUTER_DEFAULT];
  const fallback = providers[env.LLM_FALLBACK];

  return {
    name: primary.name,
    async generateText(input: GenerateTextInput): Promise<GenerateTextResult> {
      try {
        return await primary.generateText(input);
      } catch (error) {
        if (primary.name === fallback.name) {
          throw error;
        }

        return fallback.generateText(input);
      }
    }
  };
};
