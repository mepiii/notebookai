-- purpose: seed local NotebookAI auth and notebook fixtures for manual development and smoke tests.
-- callers: Supabase local seed runner during `supabase db reset`.
-- deps: auth.users plus public schema from initial migrations.
-- api: inserts one confirmed demo user, workspace, notebooks, sources, chunks, conversation, message, citation, and telemetry rows.
-- side effects: populates deterministic UUID fixtures under `demo@example.com` with password `password123`.

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
)
values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated',
  'authenticated',
  'demo@example.com',
  crypt('password123', gen_salt('bf')),
  timezone('utc', now()),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"name":"Demo User"}'::jsonb,
  timezone('utc', now()),
  timezone('utc', now()),
  '',
  '',
  '',
  ''
)
on conflict (id) do nothing;

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
values (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  format('{"sub":"%s","email":"%s"}', '11111111-1111-1111-1111-111111111111', 'demo@example.com')::jsonb,
  'email',
  'demo@example.com',
  timezone('utc', now()),
  timezone('utc', now()),
  timezone('utc', now())
)
on conflict (id) do nothing;

insert into public.workspaces (id, user_id, name)
values (
  '33333333-3333-3333-3333-333333333333',
  '11111111-1111-1111-1111-111111111111',
  'Demo Workspace'
)
on conflict (id) do nothing;

insert into public.notebooks (id, workspace_id, title)
values
  (
    '44444444-4444-4444-4444-444444444444',
    '33333333-3333-3333-3333-333333333333',
    'Product Notes'
  ),
  (
    '44444444-4444-4444-4444-444444444445',
    '33333333-3333-3333-3333-333333333333',
    'Research Brief'
  )
on conflict (id) do nothing;

insert into public.sources (id, notebook_id, type, title, storage_path, status)
values
  (
    '55555555-5555-5555-5555-555555555555',
    '44444444-4444-4444-4444-444444444444',
    'text',
    'Launch memo',
    'demo/launch-memo.txt',
    'indexed'
  ),
  (
    '55555555-5555-5555-5555-555555555556',
    '44444444-4444-4444-4444-444444444445',
    'text',
    'Research summary',
    'demo/research-summary.txt',
    'indexed'
  )
on conflict (id) do nothing;

insert into public.source_chunks (id, source_id, notebook_id, chunk_index, chunk_text, token_count, embedding, metadata)
values
  (
    '66666666-6666-6666-6666-666666666661',
    '55555555-5555-5555-5555-555555555555',
    '44444444-4444-4444-4444-444444444444',
    0,
    'NotebookAI answers grounded questions over uploaded sources.',
    8,
    ('[' || array_to_string(array_fill('0.0001'::text, array[3072]), ',') || ']')::extensions.vector,
    '{"page":1,"label":"intro"}'::jsonb
  ),
  (
    '66666666-6666-6666-6666-666666666662',
    '55555555-5555-5555-5555-555555555555',
    '44444444-4444-4444-4444-444444444444',
    1,
    'Retrieval is notebook scoped and uses cosine similarity over pgvector embeddings.',
    11,
    ('[' || array_to_string(array_fill('0.0002'::text, array[3072]), ',') || ']')::extensions.vector,
    '{"page":1,"label":"retrieval"}'::jsonb
  ),
  (
    '66666666-6666-6666-6666-666666666663',
    '55555555-5555-5555-5555-555555555556',
    '44444444-4444-4444-4444-444444444445',
    0,
    'Second notebook proves notebook-level isolation for retrieval and auth checks.',
    10,
    ('[' || array_to_string(array_fill('0.0003'::text, array[3072]), ',') || ']')::extensions.vector,
    '{"page":1,"label":"isolation"}'::jsonb
  )
on conflict (id) do nothing;

insert into public.conversations (id, notebook_id)
values (
  '77777777-7777-7777-7777-777777777777',
  '44444444-4444-4444-4444-444444444444'
)
on conflict (id) do nothing;

insert into public.messages (id, conversation_id, notebook_id, role, content)
values
  (
    '88888888-8888-8888-8888-888888888881',
    '77777777-7777-7777-7777-777777777777',
    '44444444-4444-4444-4444-444444444444',
    'user',
    'What does NotebookAI do?'
  ),
  (
    '88888888-8888-8888-8888-888888888882',
    '77777777-7777-7777-7777-777777777777',
    '44444444-4444-4444-4444-444444444444',
    'assistant',
    'NotebookAI answers grounded questions over uploaded sources. [66666666-6666-6666-6666-666666666661]'
  )
on conflict (id) do nothing;

insert into public.citations (id, message_id, chunk_id, notebook_id, quote, relevance_score)
values (
  '99999999-9999-9999-9999-999999999999',
  '88888888-8888-8888-8888-888888888882',
  '66666666-6666-6666-6666-666666666661',
  '44444444-4444-4444-4444-444444444444',
  'NotebookAI answers grounded questions over uploaded sources.',
  0.98
)
on conflict (id) do nothing;

insert into public.jobs (id, source_id, type, status)
values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '55555555-5555-5555-5555-555555555555',
  'embed',
  'done'
)
on conflict (id) do nothing;

insert into public.model_runs (id, message_id, provider, model_name, task_type, latency_ms, input_tokens, output_tokens, cost_estimate, success)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  '88888888-8888-8888-8888-888888888882',
  'gemini',
  'gemini-2.5-pro',
  'answer',
  420,
  128,
  42,
  0.001234,
  true
)
on conflict (id) do nothing;
