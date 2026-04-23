/**
 * purpose: Validate grounded prompt assembly and citation formatting for Task 11.
 * callers: Vitest unit suite.
 * deps: vitest, @/lib/retrieval/prompt, and @/lib/chat/citations.
 * API: Covers prompt structure from retrieved chunks plus bracket citation formatting.
 * side effects: None.
 */
import { describe, expect, it } from "vitest";
import { formatCitation } from "@/lib/chat/citations";
import { buildGroundedPrompt } from "@/lib/retrieval/prompt";
import type { RetrievedChunk } from "@/lib/types";

const retrievedChunks: RetrievedChunk[] = [
  {
    id: "chunk-1",
    sourceId: "source-1",
    notebookId: "notebook-1",
    chunkIndex: 0,
    chunkText: "NotebookAI grounds answers in uploaded sources.",
    metadata: null,
    similarity: 0.92
  },
  {
    id: "chunk-2",
    sourceId: "source-2",
    notebookId: "notebook-1",
    chunkIndex: 1,
    chunkText: "Responses should cite supporting chunks inline.",
    metadata: null,
    similarity: 0.88
  }
];

describe("formatCitation", () => {
  it("wraps a chunk id in brackets", () => {
    expect(formatCitation("chunk-1")).toBe("[chunk-1]");
  });
});

describe("buildGroundedPrompt", () => {
  it("builds a grounded prompt from the question and retrieved chunks", () => {
    expect(buildGroundedPrompt({ question: "How should answers be grounded?", chunks: retrievedChunks })).toBe(`Answer the question using only the retrieved context below. If the context is insufficient, say you do not have enough information. Cite every claim inline with bracketed chunk ids like [chunk-1].\n\nQuestion:\nHow should answers be grounded?\n\nRetrieved context:\n[chunk-1] NotebookAI grounds answers in uploaded sources.\n[chunk-2] Responses should cite supporting chunks inline.`);
  });
});
