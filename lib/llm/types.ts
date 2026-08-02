/**
 * purpose: Define shared contracts for NotebookAI text-generation providers and router calls.
 * callers: Gemini/OpenAI adapters, router, and future chat orchestration modules.
 * deps: ProviderName from shared domain types.
 * API: Task/model routing unions plus provider request/response interfaces.
 * side effects: None.
 */
import type { ProviderName } from "@/lib/types";

export type ModelTask = "answer" | "fast";

export interface GenerateTextInput {
  prompt: string;
  task: ModelTask;
}

export interface GenerateTextResult {
  text: string;
  provider: ProviderName;
  model: string;
}

export interface LlmProvider {
  readonly name: ProviderName;
  generateText(input: GenerateTextInput): Promise<GenerateTextResult>;
}
