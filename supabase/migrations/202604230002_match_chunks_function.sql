-- purpose: expose notebook-scoped vector retrieval helper for grounded answering.
-- callers: Supabase RPC `match_source_chunks` from retrieval application code.
-- deps: public.source_chunks, pgvector cosine operator, RLS on source_chunks.
-- api: returns top-N notebook chunks with similarity scores and source metadata.
-- side effects: creates stable SQL function callable by authenticated and service roles.

drop function if exists public.match_source_chunks(uuid, vector, integer, double precision);

create or replace function public.match_source_chunks (
  filter_notebook_id uuid,
  query_embedding vector(3072),
  match_count integer default 8,
  match_threshold double precision default 0
)
returns table (
  id uuid,
  source_id uuid,
  notebook_id uuid,
  chunk_index integer,
  chunk_text text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    chunk.id,
    chunk.source_id,
    chunk.notebook_id,
    chunk.chunk_index,
    chunk.chunk_text,
    chunk.metadata,
    1 - (chunk.embedding <=> query_embedding) as similarity
  from public.source_chunks as chunk
  where chunk.notebook_id = filter_notebook_id
    and 1 - (chunk.embedding <=> query_embedding) >= match_threshold
  order by chunk.embedding <=> query_embedding, chunk.id
  limit greatest(match_count, 1);
$$;

grant execute on function public.match_source_chunks(uuid, vector, integer, double precision) to authenticated, service_role;
