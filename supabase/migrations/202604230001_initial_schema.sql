-- purpose: create NotebookAI MVP schema, extensions, indexes, RLS, and auth-safe policies.
-- callers: Supabase migration runner and local `supabase db reset` workflows.
-- deps: auth.users, auth.uid(), pgcrypto, pgvector.
-- api: creates public tables for workspaces, notebooks, ingestion, chat, and telemetry.
-- side effects: installs extensions, enables RLS, grants authenticated users notebook-scoped access.

create extension if not exists pgcrypto;
create extension if not exists vector;

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.notebooks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references public.notebooks (id) on delete cascade,
  type text not null check (type in ('pdf', 'text', 'url')),
  title text not null,
  storage_path text,
  source_url text,
  status text not null check (status in ('queued', 'processing', 'indexed', 'failed')),
  error_text text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint sources_location_check check (
    (type = 'url' and source_url is not null and storage_path is null)
    or (type in ('pdf', 'text') and storage_path is not null and source_url is null)
  ),
  unique (id, notebook_id)
);

create table public.source_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null,
  notebook_id uuid not null references public.notebooks (id) on delete cascade,
  chunk_index integer not null,
  chunk_text text not null,
  token_count integer not null check (token_count >= 0),
  embedding vector(3072) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  unique (id, notebook_id),
  unique (source_id, chunk_index),
  foreign key (source_id, notebook_id)
    references public.sources (id, notebook_id)
    on delete cascade
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references public.notebooks (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (id, notebook_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  notebook_id uuid not null references public.notebooks (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (id, notebook_id),
  foreign key (conversation_id, notebook_id)
    references public.conversations (id, notebook_id)
    on delete cascade
);

create view public.message_notebook_scope
as
select
  message.id,
  message.notebook_id
from public.messages as message;

create table public.citations (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null,
  chunk_id uuid not null,
  notebook_id uuid not null references public.notebooks (id) on delete cascade,
  quote text not null,
  relevance_score double precision not null check (relevance_score >= 0 and relevance_score <= 1),
  created_at timestamptz not null default timezone('utc', now()),
  unique (message_id, chunk_id),
  foreign key (message_id, notebook_id)
    references public.messages (id, notebook_id)
    on delete cascade,
  foreign key (chunk_id, notebook_id)
    references public.source_chunks (id, notebook_id)
    on delete cascade
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources (id) on delete cascade,
  type text not null check (type in ('parse', 'chunk', 'embed', 'reindex')),
  status text not null check (status in ('queued', 'running', 'done', 'failed')),
  error_text text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.model_runs (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  provider text not null check (provider in ('gemini', 'openai')),
  model_name text not null,
  task_type text not null check (task_type in ('answer', 'rewrite', 'summary')),
  latency_ms integer not null check (latency_ms >= 0),
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  cost_estimate numeric(10, 6) check (cost_estimate is null or cost_estimate >= 0),
  success boolean not null,
  error_code text,
  created_at timestamptz not null default timezone('utc', now())
);

alter view public.message_notebook_scope set (security_invoker = true);

create index workspaces_user_created_idx on public.workspaces (user_id, created_at desc);
create index notebooks_workspace_created_idx on public.notebooks (workspace_id, created_at desc);
create index sources_notebook_status_created_idx on public.sources (notebook_id, status, created_at desc);
create index source_chunks_notebook_source_idx on public.source_chunks (notebook_id, source_id);
create index source_chunks_source_chunk_index_idx on public.source_chunks (source_id, chunk_index);
create index conversations_notebook_created_idx on public.conversations (notebook_id, created_at desc);
create index messages_conversation_created_idx on public.messages (conversation_id, created_at);
create index citations_message_idx on public.citations (message_id);
create index citations_chunk_idx on public.citations (chunk_id);
create index jobs_source_status_created_idx on public.jobs (source_id, status, created_at desc);
create index model_runs_message_created_idx on public.model_runs (message_id, created_at desc);
create index source_chunks_embedding_idx on public.source_chunks using hnsw (embedding vector_cosine_ops);

alter table public.workspaces enable row level security;
alter table public.notebooks enable row level security;
alter table public.sources enable row level security;
alter table public.source_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.citations enable row level security;
alter table public.jobs enable row level security;
alter table public.model_runs enable row level security;

create policy "workspace owner access"
on public.workspaces
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "notebook owner access"
on public.notebooks
for all
using (
  exists (
    select 1
    from public.workspaces workspace
    where workspace.id = notebooks.workspace_id
      and workspace.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.workspaces workspace
    where workspace.id = notebooks.workspace_id
      and workspace.user_id = auth.uid()
  )
);

create policy "source owner access"
on public.sources
for all
using (
  exists (
    select 1
    from public.notebooks notebook
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where notebook.id = sources.notebook_id
      and workspace.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.notebooks notebook
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where notebook.id = sources.notebook_id
      and workspace.user_id = auth.uid()
  )
);

create policy "chunk owner access"
on public.source_chunks
for all
using (
  exists (
    select 1
    from public.notebooks notebook
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where notebook.id = source_chunks.notebook_id
      and workspace.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.notebooks notebook
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where notebook.id = source_chunks.notebook_id
      and workspace.user_id = auth.uid()
  )
);

create policy "conversation owner access"
on public.conversations
for all
using (
  exists (
    select 1
    from public.notebooks notebook
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where notebook.id = conversations.notebook_id
      and workspace.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.notebooks notebook
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where notebook.id = conversations.notebook_id
      and workspace.user_id = auth.uid()
  )
);

create policy "message owner access"
on public.messages
for all
using (
  exists (
    select 1
    from public.conversations conversation
    join public.notebooks notebook on notebook.id = conversation.notebook_id
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where conversation.id = messages.conversation_id
      and workspace.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.conversations conversation
    join public.notebooks notebook on notebook.id = conversation.notebook_id
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where conversation.id = messages.conversation_id
      and workspace.user_id = auth.uid()
  )
);

create policy "citation owner access"
on public.citations
for all
using (
  exists (
    select 1
    from public.messages message
    join public.conversations conversation on conversation.id = message.conversation_id
    join public.notebooks notebook on notebook.id = conversation.notebook_id
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where message.id = citations.message_id
      and workspace.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.messages message
    join public.conversations conversation on conversation.id = message.conversation_id
    join public.notebooks notebook on notebook.id = conversation.notebook_id
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where message.id = citations.message_id
      and workspace.user_id = auth.uid()
  )
);

create policy "job owner access"
on public.jobs
for all
using (
  exists (
    select 1
    from public.sources source
    join public.notebooks notebook on notebook.id = source.notebook_id
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where source.id = jobs.source_id
      and workspace.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.sources source
    join public.notebooks notebook on notebook.id = source.notebook_id
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where source.id = jobs.source_id
      and workspace.user_id = auth.uid()
  )
);

create policy "model run owner access"
on public.model_runs
for all
using (
  exists (
    select 1
    from public.messages message
    join public.conversations conversation on conversation.id = message.conversation_id
    join public.notebooks notebook on notebook.id = conversation.notebook_id
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where message.id = model_runs.message_id
      and workspace.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.messages message
    join public.conversations conversation on conversation.id = message.conversation_id
    join public.notebooks notebook on notebook.id = conversation.notebook_id
    join public.workspaces workspace on workspace.id = notebook.workspace_id
    where message.id = model_runs.message_id
      and workspace.user_id = auth.uid()
  )
);

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
