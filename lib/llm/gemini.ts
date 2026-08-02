/**
 * purpose: Generate text with Gemini models selected from validated server environment settings.
 * callers: LLM router and future chat orchestration modules.
 * deps: @google/genai SDK, env, and shared LLM contracts.
 * API: createGeminiProvider() -> LlmProvider.
 * side effects: Performs outbound Gemini text-generation requests.
 */
import { GoogleGenAI } from "@google/genai";
import { env } from "@/lib/env";
import type { GenerateTextInput, GenerateTextResult, LlmProvider, ModelTask } from "@/lib/llm/types";

const getModel = (task: ModelTask): string => task === "fast" ? env.GEMINI_MODEL_FAST : env.GEMINI_MODEL_ANSWER;

export const createGeminiProvider = (): LlmProvider => {
  const client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

  return {
    name: "gemini",
    async generateText({ prompt, task }: GenerateTextInput): Promise<GenerateTextResult> {
      const model = getModel(task);
      const response = await client.models.generateContent({
        model,
        contents: prompt
      });

      return {
        text: response.text ?? "",
        provider: "gemini",
        model
      };
    }
  };
};
