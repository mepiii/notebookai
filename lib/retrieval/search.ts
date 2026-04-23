/**
 * purpose: Fetch notebook-scoped retrieved chunks from the vector match RPC.
 * callers: Future chat retrieval and grounded answer assembly flows.
 * deps: @supabase/supabase-js rpc client shape and shared RetrievedChunk type.
 * API: searchNotebookChunks(client, notebookId, embedding) -> Promise<RetrievedChunk[]>.
 * side effects: Executes a Supabase RPC query.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { RetrievedChunk } from "@/lib/types";

type MatchSourceChunkRow = {
  id: string;
  source_id: string;
  notebook_id: string;
  chunk_index: number;
  chunk_text: string;
  metadata: Record<string, unknown> | null;
  similarity: number;
};

export const searchNotebookChunks = async (
  client: Pick<SupabaseClient, "rpc">,
  notebookId: string,
  embedding: number[]
): Promise<RetrievedChunk[]> => {
  const queryEmbedding = embedding.filter((value) => Number.isFinite(value));

  if (!queryEmbedding.length) {
    return [];
  }

  const { data, error } = await client.rpc("match_source_chunks", {
    filter_notebook_id: notebookId,
    query_embedding: queryEmbedding,
    match_count: 8,
    match_threshold: 0
  });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as MatchSourceChunkRow[])
    .filter(({ notebook_id, chunk_text, similarity }) => notebook_id === notebookId && !!chunk_text.trim() && Number.isFinite(similarity))
    .map(({ id, source_id, notebook_id, chunk_index, chunk_text, metadata, similarity }) => ({
      id,
      sourceId: source_id,
      notebookId: notebook_id,
      chunkIndex: chunk_index,
      chunkText: chunk_text,
      metadata,
      similarity
    }));
};
