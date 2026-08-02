/**
 * purpose: Generate text with OpenAI models selected from validated server environment settings.
 * callers: LLM router and future chat orchestration modules.
 * deps: openai SDK, env, and shared LLM contracts.
 * API: createOpenAIProvider() -> LlmProvider.
 * side effects: Performs outbound OpenAI text-generation requests.
 */
import OpenAI from "openai";
import { env } from "@/lib/env";
import type { GenerateTextInput, GenerateTextResult, LlmProvider, ModelTask } from "@/lib/llm/types";

const getModel = (task: ModelTask): string => task === "fast" ? env.OPENAI_MODEL_FAST : env.OPENAI_MODEL_ANSWER;

export const createOpenAIProvider = (): LlmProvider => {
  const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });

  return {
    name: "openai",
    async generateText({ prompt, task }: GenerateTextInput): Promise<GenerateTextResult> {
      const model = getModel(task);
      const response = await client.responses.create({
        model,
        input: prompt
      });

      return {
        text: response.output_text ?? "",
        provider: "openai",
        model
      };
    }
  };
};
