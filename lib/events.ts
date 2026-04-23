/**
 * purpose: Persist notebook chat artifacts and model run telemetry.
 * callers: Chat API routes and future analytics instrumentation.
 * deps: @/lib/db/server and shared chat types.
 * API: persistChatArtifacts(input) writes conversation, messages, citations, and model run rows.
 * side effects: Inserts telemetry rows into Supabase tables.
 */
import type { createSupabaseServerClient } from "@/lib/db/server";
import type { CitationRecord, ProviderName } from "@/lib/types";

type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

type PersistChatArtifactsInput = {
  supabase: SupabaseClient;
  notebookId: string;
  question: string;
  answer: string;
  citations: CitationRecord[];
  modelRun: {
    provider: ProviderName;
    model: string;
    latencyMs: number;
    success: boolean;
    errorCode?: string | null;
  };
};

type ConversationInsert = { notebook_id: string };
type MessageInsert = {
  conversation_id: string;
  notebook_id: string;
  role: "user" | "assistant";
  content: string;
};
type CitationInsert = {
  message_id: string;
  chunk_id: string;
  notebook_id: string;
  quote: string;
  relevance_score: number;
};
type ModelRunInsert = {
  message_id: string;
  provider: ProviderName;
  model_name: string;
  task_type: "answer";
  latency_ms: number;
  input_tokens: null;
  output_tokens: null;
  cost_estimate: null;
  success: boolean;
  error_code: string | null;
};

type IdRow = { id: string };

const insertConversation = async (supabase: SupabaseClient, notebookId: string) => {
  const { data, error } = await supabase.from("conversations").insert({ notebook_id: notebookId } satisfies ConversationInsert).select("id").single();

  if (error || !(data as IdRow | null)?.id) {
    throw new Error(error?.message ?? "Could not create conversation");
  }

  return (data as IdRow).id;
};

const insertMessage = async (supabase: SupabaseClient, payload: MessageInsert) => {
  const { data, error } = await supabase.from("messages").insert(payload).select("id").single();

  if (error || !(data as IdRow | null)?.id) {
    throw new Error(error?.message ?? "Could not create message");
  }

  return (data as IdRow).id;
};

const insertCitations = async (supabase: SupabaseClient, assistantMessageId: string, notebookId: string, citations: CitationRecord[]) => {
  if (!citations.length) {
    return;
  }

  const payload: CitationInsert[] = citations.map(({ chunkId, quote, relevanceScore }) => ({
    message_id: assistantMessageId,
    chunk_id: chunkId,
    notebook_id: notebookId,
    quote,
    relevance_score: relevanceScore
  }));
  const { error } = await supabase.from("citations").insert(payload);

  if (error) {
    throw new Error(error.message);
  }
};

const insertModelRun = async (supabase: SupabaseClient, payload: ModelRunInsert) => {
  const { error } = await supabase.from("model_runs").insert(payload);

  if (error) {
    throw new Error(error.message);
  }
};

export const persistChatArtifacts = async ({ supabase, notebookId, question, answer, citations, modelRun }: PersistChatArtifactsInput) => {
  const conversationId = await insertConversation(supabase, notebookId);
  await insertMessage(supabase, {
    conversation_id: conversationId,
    notebook_id: notebookId,
    role: "user",
    content: question
  });
  const assistantMessageId = await insertMessage(supabase, {
    conversation_id: conversationId,
    notebook_id: notebookId,
    role: "assistant",
    content: answer
  });
  await insertCitations(supabase, assistantMessageId, notebookId, citations);
  await insertModelRun(supabase, {
    message_id: assistantMessageId,
    provider: modelRun.provider,
    model_name: modelRun.model,
    task_type: "answer",
    latency_ms: modelRun.latencyMs,
    input_tokens: null,
    output_tokens: null,
    cost_estimate: null,
    success: modelRun.success,
    error_code: modelRun.errorCode ?? null
  });
};
