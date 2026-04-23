/**
 * purpose: Build a grounded answer prompt from a user question and retrieved chunks.
 * callers: Future chat route orchestration and retrieval-focused tests.
 * deps: RetrievedChunk domain type and inline citation formatter.
 * API: buildGroundedPrompt({ question, chunks }) -> prompt string.
 * side effects: None.
 */
import { formatCitation } from "@/lib/chat/citations";
import type { RetrievedChunk } from "@/lib/types";

interface BuildGroundedPromptInput {
  question: string;
  chunks: RetrievedChunk[];
}

export const buildGroundedPrompt = ({ question, chunks }: BuildGroundedPromptInput): string => {
  const context = chunks.map(({ id, chunkText }) => `${formatCitation(id)} ${chunkText}`).join("\n");

  return [
    "Answer the question using only the retrieved context below. If the context is insufficient, say you do not have enough information. Cite every claim inline with bracketed chunk ids like [chunk-1].",
    "",
    "Question:",
    question,
    "",
    "Retrieved context:",
    context
  ].join("\n");
};
