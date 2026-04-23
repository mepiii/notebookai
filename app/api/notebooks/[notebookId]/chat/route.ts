/**
 * purpose: Answer notebook-scoped grounded chat requests with inline citations.
 * callers: Future notebook chat UI and integration tests.
 * deps: next/server, @/lib/db/server, telemetry helpers, retrieval helpers, embeddings, and LLM router.
 * API: POST(request, context) -> grounded answer plus citations for an owned notebook.
 * side effects: Reads auth state, verifies notebook ownership, performs retrieval, calls configured LLM provider, and persists chat telemetry.
 */
import { NextResponse } from "next/server";
import { persistChatArtifacts } from "@/lib/events";
import { createSupabaseServerClient } from "@/lib/db/server";
import { embedText } from "@/lib/llm/embeddings";
import { createLlmRouter } from "@/lib/llm/router";
import { buildGroundedPrompt } from "@/lib/retrieval/prompt";
import { searchNotebookChunks } from "@/lib/retrieval/search";
import type { CitationRecord } from "@/lib/types";

type WorkspaceRow = { id: string };
type NotebookRow = { id: string };
type RouteContext = { params: Promise<{ notebookId: string }> };

const UNAUTHORIZED_ERROR = "Unauthorized";
const GENERIC_ERROR = "Something went wrong";
const NOTEBOOK_NOT_FOUND_ERROR = "Notebook not found";
const INSUFFICIENT_CONTEXT_ANSWER = "I do not have enough information in this notebook to answer that.";
const MAX_MESSAGE_LENGTH = 4_000;

const getAuth = async () => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { error: NextResponse.json({ error: UNAUTHORIZED_ERROR }, { status: 401 }) };
  }

  return { supabase, userId: user.id };
};

const listOwnedWorkspaceIds = async (supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, userId: string) => {
  const { data, error } = await supabase.from("workspaces").select("id").eq("user_id", userId).order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return ((data as WorkspaceRow[] | null) ?? []).map(({ id }) => id);
};

const assertOwnedNotebook = async (supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, userId: string, notebookId: string) => {
  const workspaceIds = await listOwnedWorkspaceIds(supabase, userId);

  if (!workspaceIds.length) {
    return { error: NextResponse.json({ error: NOTEBOOK_NOT_FOUND_ERROR }, { status: 404 }) };
  }

  const { data, error } = await supabase.from("notebooks").select("id").in("workspace_id", workspaceIds).eq("id", notebookId).single();

  if (error || !(data as NotebookRow | null)?.id) {
    return { error: NextResponse.json({ error: NOTEBOOK_NOT_FOUND_ERROR }, { status: 404 }) };
  }

  return { notebookId };
};

const readMessage = async (request: Request) => {
  const body = (await request.json().catch(() => null)) as { message?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!message) {
    return { error: NextResponse.json({ error: "Message is required" }, { status: 400 }) };
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return { error: NextResponse.json({ error: "Message is too long" }, { status: 400 }) };
  }

  return { message };
};

const toCitation = ({ id, chunkText, similarity }: { id: string; chunkText: string; similarity: number }): CitationRecord => ({
  chunkId: id,
  quote: chunkText,
  relevanceScore: similarity
});

const persistChat = async ({
  supabase,
  notebookId,
  question,
  answer,
  citations,
  provider,
  model,
  latencyMs
}: {
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
  notebookId: string;
  question: string;
  answer: string;
  citations: CitationRecord[];
  provider: "gemini" | "openai";
  model: string;
  latencyMs: number;
}) => {
  try {
    await persistChatArtifacts({
      supabase,
      notebookId,
      question,
      answer,
      citations,
      modelRun: {
        provider,
        model,
        latencyMs,
        success: true,
        errorCode: null
      }
    });
  } catch {}
};

export const POST = async (request: Request, context: RouteContext) => {
  const auth = await getAuth();

  if ("error" in auth) {
    return auth.error;
  }

  const { notebookId } = await context.params;
  const payload = await readMessage(request);

  if ("error" in payload) {
    return payload.error;
  }

  try {
    const ownership = await assertOwnedNotebook(auth.supabase, auth.userId, notebookId);

    if ("error" in ownership) {
      return ownership.error;
    }

    const startedAt = Date.now();
    const embedding = await embedText(payload.message);
    const chunks = await searchNotebookChunks(auth.supabase, notebookId, embedding);
    const citations = chunks.map(toCitation);

    if (!chunks.length) {
      return NextResponse.json({
        answer: INSUFFICIENT_CONTEXT_ANSWER,
        citations
      });
    }

    const prompt = buildGroundedPrompt({ question: payload.message, chunks });
    const result = await createLlmRouter().generateText({ prompt, task: "answer" });

    await persistChat({
      supabase: auth.supabase,
      notebookId,
      question: payload.message,
      answer: result.text,
      citations,
      provider: result.provider,
      model: result.model,
      latencyMs: Date.now() - startedAt
    });

    return NextResponse.json({
      answer: result.text,
      citations
    });
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
};
