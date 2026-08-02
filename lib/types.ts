/**
 * purpose: Define shared NotebookAI domain types used across app and worker layers.
 * callers: Shared UI, API, worker, retrieval, and LLM modules.
 * deps: None.
 * API: Exported domain unions plus citation and retrieval contracts.
 * side effects: None.
 */
export type SourceType = "pdf" | "text" | "url";
export type SourceStatus = "queued" | "processing" | "indexed" | "failed";
export type MessageRole = "user" | "assistant" | "system";
export type ProviderName = "gemini" | "openai";

export interface CitationRecord {
  chunkId: string;
  quote: string;
  relevanceScore: number;
}

export interface RetrievedChunk {
  id: string;
  sourceId: string;
  notebookId: string;
  chunkIndex: number;
  chunkText: string;
  metadata: Record<string, unknown> | null;
  similarity: number;
}
