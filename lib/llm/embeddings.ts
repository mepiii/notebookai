/**
 * purpose: Generate embedding vectors for retrieval-ready user input with the configured OpenAI model.
 * callers: Retrieval helpers and future chat orchestration modules.
 * deps: openai SDK plus validated server env access.
 * API: embedText(input) -> Promise<number[]>.
 * side effects: Performs an outbound OpenAI embeddings request.
 */
import OpenAI from "openai";
import { env } from "@/lib/env";

const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });

export const embedText = async (input: string): Promise<number[]> => {
  const response = await client.embeddings.create({
    model: env.OPENAI_EMBEDDING_MODEL,
    input
  });

  return response.data[0]?.embedding ?? [];
};
