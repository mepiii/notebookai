# NotebookAI

NotebookAI is a Next.js + Supabase research workspace for uploading sources, indexing notebook-scoped chunks, and asking grounded questions with inline citations.

## Current status

Implemented and verified:
- notebook creation and listing
- notebook detail workspace
- source upload and source listing
- grounded chat API with citations
- Gemini primary / OpenAI fallback router
- OpenAI embeddings + pgvector retrieval RPC
- onboarding landing, signup, login pages
- health route, telemetry persistence, auth/retrieval hardening
- worker parsing/chunking helpers
- local seed fixtures for auth + notebook smoke tests

Not finished yet:
- background queue processing wired to real enqueue flow
- production deploy wiring for all secrets/services
- hosted auth redirect configuration
- final cloud seeding / hosted storage bucket setup

## Stack

- Next.js App Router
- TypeScript
- Supabase Auth
- Supabase Postgres + pgvector
- Supabase Storage
- BullMQ + Redis
- Gemini + OpenAI
- Vitest + Playwright

## Product flow

1. User signs up or logs in.
2. User creates notebook.
3. User uploads PDF or text-like source.
4. Source rows appear in notebook workspace.
5. Chat route embeds question, retrieves notebook chunks, generates grounded answer, returns citations.
6. Conversation/message/citation/model-run telemetry persists for successful generated answers.

## Project structure

- `app/` — App Router pages and API routes
- `components/` — notebook, source, auth UI
- `lib/` — auth, db clients, storage, retrieval, llm, telemetry helpers
- `worker/` — queue and parsing helpers
- `supabase/migrations/` — schema + retrieval RPC
- `supabase/seed.sql` — local demo auth/notebook fixtures
- `tests/unit/` — unit coverage
- `tests/integration/` — API and worker coverage
- `tests/e2e/` — Playwright smoke coverage

## Local setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create local env file

Copy `.env.example` to `.env.local` and fill required values.

```bash
cp .env.example .env.local
```

### 3. Required environment variables

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_DB_PASSWORD=
REDIS_URL=
GEMINI_API_KEY=
GEMINI_MODEL_ANSWER=gemini-2.5-pro
GEMINI_MODEL_FAST=gemini-2.5-flash
OPENAI_API_KEY=
OPENAI_MODEL_ANSWER=gpt-4.1
OPENAI_MODEL_FAST=gpt-4.1-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-large
LLM_ROUTER_DEFAULT=gemini
LLM_FALLBACK=openai
EMBEDDING_PROVIDER=openai
APP_URL=http://localhost:3000
```

## Supabase setup

### Local / hosted database expectations

Schema assumes:
- `pgcrypto` in `extensions` schema
- `vector` in `extensions` schema
- `source_chunks.embedding` uses `extensions.vector(3072)`
- retrieval RPC `match_source_chunks`
- RLS enabled on app tables

### Apply migrations

Use Supabase CLI or dashboard SQL runner.

Local common flow:

```bash
supabase start
supabase db reset
```

That reapplies migrations and local `supabase/seed.sql`.

### Auth configuration

Hosted Supabase later must configure:
- `SITE_URL` to deployed app URL
- local redirect URLs such as `http://localhost:3000/login` and `http://localhost:3000/signup`
- preview / production redirect URLs if using email confirmation or magic links

Server auth notes:
- server checks should use `auth.getUser()`
- browser code should use `createBrowserClient`
- cookie refresh belongs in middleware / server client flow

### Storage configuration

App uploads to storage bucket named `sources`.

Create bucket before real uploads work:
- bucket name: `sources`
- private bucket recommended

Current code writes files under:
- `{notebookId}/{timestamp}-{sanitized-file-name}`

## Redis / worker setup

Worker entrypoint:

```bash
npm run worker
```

Current queue/runtime status:
- BullMQ queue helpers exist
- parser/chunking helpers exist
- real enqueue path from source upload is not wired yet
- Redis still required once full async ingestion is connected

## Demo seed data

Local seed creates:
- demo user: `demo@example.com`
- password: `password123`
- demo workspace
- seeded notebook data
- seeded source chunks
- seeded conversation/message/citation/model run rows

Use after local reset:

```bash
supabase db reset
```

Seed intent:
- verify auth flow quickly
- verify notebook list/detail rendering
- verify grounded answer data shape

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run test
npm run test:e2e
npm run worker
```

## Verification commands

Full verified checks from this branch:

```bash
npm run lint
npm run test
npm run test:e2e -- tests/e2e/onboarding.spec.ts
npm run build
```

## API overview

### `GET /api/health`
Returns:
- `ok`
- `service`
- `timestamp`

### `GET /api/notebooks`
Lists caller-owned notebooks.

### `POST /api/notebooks`
Creates notebook in caller-owned personal workspace.

### `GET /api/notebooks/[notebookId]/sources`
Lists sources for owned notebook.

### `POST /api/notebooks/[notebookId]/sources`
Accepts validated uploads.

Current allowed upload types:
- `.pdf`
- `.txt`
- `.md`
- `.csv`
- `.json`

Current upload limits:
- rejects empty files
- rejects files over 10 MB
- rejects unsupported types

### `POST /api/notebooks/[notebookId]/chat`
Flow:
- verify caller owns notebook
- validate message length
- embed question
- retrieve notebook chunks
- if no chunks, return insufficient-context answer
- else generate answer through router
- persist telemetry best-effort

## Architecture notes

### LLM routing
- default provider from `LLM_ROUTER_DEFAULT`
- fallback provider from `LLM_FALLBACK`
- embeddings currently OpenAI-backed

### Retrieval
- notebook-scoped RPC match
- cosine similarity over pgvector embeddings
- empty/invalid embedding arrays short-circuit to no results
- only chunks matching notebook id and usable content survive mapping

### Telemetry persistence
Successful generated answers persist:
- conversation
- user message
- assistant message
- citations
- model run row

No-chunk fallback answers intentionally skip model generation and telemetry persistence.

## Later configuration checklist

Still need configure later:
- real `NEXT_PUBLIC_SUPABASE_URL`
- real `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- real `SUPABASE_SERVICE_ROLE_KEY`
- real `SUPABASE_DB_PASSWORD`
- real `REDIS_URL`
- real `GEMINI_API_KEY`
- real `OPENAI_API_KEY`
- hosted Supabase Auth `SITE_URL`
- hosted Supabase Auth redirect URLs
- storage bucket `sources`
- worker deployment process
- queue enqueue path from uploads to worker
- production APP_URL
- production monitoring / alerts around `/api/health`

## Known limitations

- source upload creates DB row + storage upload, but not full async ingestion yet
- PDF parser still placeholder byte-to-text behavior
- URL parser exists in worker helpers but no UI path yet
- model token/cost fields persist as null in runtime path
- README documents setup, but hosted infra still needs real secrets and Supabase dashboard config

## Safe next steps

1. Wire upload route to actual BullMQ enqueue + job status updates.
2. Replace placeholder PDF parser with real extraction.
3. Add hosted Supabase bucket + auth redirect config.
4. Add seeded storage fixture or ingestion bootstrap for local source files.
5. Add deploy instructions for app + worker runtimes.
