/**
 * purpose: Verify grounded chat route orchestration plus embedding and retrieval helpers.
 * callers: Vitest integration suite.
 * deps: vitest plus mocked OpenAI client, Supabase server client, retrieval helpers, and LLM router.
 * API: Exercises Task 9 helper contracts and Task 12 POST /api/notebooks/:id/chat behavior.
 * side effects: Mocks module state for route-level auth, retrieval, and generation dependencies.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const createMock = vi.fn();
const openAIMock = vi.fn(() => ({
  embeddings: { create: createMock }
}));
const envMock = {
  OPENAI_API_KEY: "openai-key",
  OPENAI_EMBEDDING_MODEL: "text-embedding-3-large"
};
const getUserMock = vi.fn();
const workspacesSelectMock = vi.fn();
const notebooksSelectMock = vi.fn();
const searchNotebookChunksMock = vi.fn();
const embedTextMock = vi.fn();
const buildGroundedPromptMock = vi.fn();
const generateTextMock = vi.fn();
const persistChatArtifactsMock = vi.fn();
const createLlmRouterMock = vi.fn(() => ({
  generateText: generateTextMock
}));
const createSupabaseServerClientMock = vi.fn(async () => ({
  auth: { getUser: getUserMock },
  from: (table: string) => {
    if (table === "workspaces") {
      return { select: workspacesSelectMock };
    }

    if (table === "notebooks") {
      return { select: notebooksSelectMock };
    }

    throw new Error(`Unexpected table: ${table}`);
  }
}));

vi.mock("openai", () => ({
  default: openAIMock
}));

vi.mock("@/lib/env", () => ({
  env: envMock
}));

vi.mock("@/lib/db/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock
}));

vi.mock("@/lib/llm/embeddings", () => ({
  embedText: embedTextMock
}));

vi.mock("@/lib/retrieval/search", () => ({
  searchNotebookChunks: searchNotebookChunksMock
}));

vi.mock("@/lib/retrieval/prompt", () => ({
  buildGroundedPrompt: buildGroundedPromptMock
}));

vi.mock("@/lib/llm/router", () => ({
  createLlmRouter: createLlmRouterMock
}));

vi.mock("@/lib/events", () => ({
  persistChatArtifacts: persistChatArtifactsMock
}));

describe("chat retrieval groundwork", () => {
  beforeEach(() => {
    vi.resetModules();
    createMock.mockReset();
    openAIMock.mockClear();
  });

  it("embeds text with the configured OpenAI embedding model", async () => {
    createMock.mockResolvedValue({
      data: [{ embedding: [0.1, 0.2, 0.3] }]
    });
    const { embedText } = await vi.importActual<typeof import("@/lib/llm/embeddings")>("@/lib/llm/embeddings");

    await expect(embedText("What is retrieval?")).resolves.toEqual([0.1, 0.2, 0.3]);
    expect(openAIMock).toHaveBeenCalledWith({ apiKey: "openai-key" });
    expect(createMock).toHaveBeenCalledWith({
      model: "text-embedding-3-large",
      input: "What is retrieval?"
    });
  });

  it("searches notebook chunks through the scoped match_source_chunks rpc", async () => {
    const rpcMock = vi.fn().mockResolvedValue({
      data: [
        {
          id: "chunk-1",
          source_id: "source-1",
          notebook_id: "notebook-1",
          chunk_index: 0,
          chunk_text: "Grounded answer text",
          metadata: { title: "Source title" },
          similarity: 0.92
        }
      ],
      error: null
    });
    const client = { rpc: rpcMock };
    const { searchNotebookChunks } = await vi.importActual<typeof import("@/lib/retrieval/search")>("@/lib/retrieval/search");

    await expect(searchNotebookChunks(client as never, "notebook-1", [0.1, 0.2])).resolves.toEqual([
      {
        id: "chunk-1",
        sourceId: "source-1",
        notebookId: "notebook-1",
        chunkIndex: 0,
        chunkText: "Grounded answer text",
        metadata: { title: "Source title" },
        similarity: 0.92
      }
    ]);
    expect(rpcMock).toHaveBeenCalledWith("match_source_chunks", {
      filter_notebook_id: "notebook-1",
      query_embedding: [0.1, 0.2],
      match_count: 8,
      match_threshold: 0
    });
  });
});

describe("notebook chat API", () => {
  beforeEach(() => {
    vi.resetModules();
    getUserMock.mockReset();
    workspacesSelectMock.mockReset();
    notebooksSelectMock.mockReset();
    searchNotebookChunksMock.mockReset();
    embedTextMock.mockReset();
    buildGroundedPromptMock.mockReset();
    generateTextMock.mockReset();
    persistChatArtifactsMock.mockReset();
    createLlmRouterMock.mockClear();
  });

  it("returns 400 for blank chat messages", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const { POST } = await import("@/app/api/notebooks/[notebookId]/chat/route");

    const response = (await POST(new Request("http://localhost/api/notebooks/notebook-1/chat", {
      method: "POST",
      body: JSON.stringify({ message: "   " }),
      headers: { "content-type": "application/json" }
    }), { params: Promise.resolve({ notebookId: "notebook-1" }) }))!;

    expect(response.status).toBe(400);
    expect(embedTextMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ error: "Message is required" });
  });

  it("returns 400 for oversized chat messages", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const { POST } = await import("@/app/api/notebooks/[notebookId]/chat/route");

    const response = (await POST(new Request("http://localhost/api/notebooks/notebook-1/chat", {
      method: "POST",
      body: JSON.stringify({ message: "x".repeat(4001) }),
      headers: { "content-type": "application/json" }
    }), { params: Promise.resolve({ notebookId: "notebook-1" }) }))!;

    expect(response.status).toBe(400);
    expect(embedTextMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ error: "Message is too long" });
  });

  it("returns 401 for unauthenticated chat requests", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });
    const { POST } = await import("@/app/api/notebooks/[notebookId]/chat/route");

    const response = (await POST(new Request("http://localhost/api/notebooks/notebook-1/chat", {
      method: "POST",
      body: JSON.stringify({ message: "What is this notebook about?" }),
      headers: { "content-type": "application/json" }
    }), { params: Promise.resolve({ notebookId: "notebook-1" }) }))!;


    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("returns 404 when the notebook is not owned by the caller", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const workspacesOrderMock = vi.fn().mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const notebooksEqMock = vi.fn(() => ({ single: vi.fn().mockResolvedValue({ data: null, error: { message: "not found" } }) }));
    const notebooksInMock = vi.fn(() => ({ eq: notebooksEqMock }));
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    const { POST } = await import("@/app/api/notebooks/[notebookId]/chat/route");

    const response = (await POST(new Request("http://localhost/api/notebooks/notebook-9/chat", {
      method: "POST",
      body: JSON.stringify({ message: "What is this notebook about?" }),
      headers: { "content-type": "application/json" }
    }), { params: Promise.resolve({ notebookId: "notebook-9" }) }))!;


    expect(response.status).toBe(404);
    expect(embedTextMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ error: "Notebook not found" });
  });

  it("returns a grounded answer with citations for owned notebooks", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const workspacesOrderMock = vi.fn().mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const notebooksSingleMock = vi.fn().mockResolvedValue({ data: { id: "notebook-1" }, error: null });
    const notebooksEqMock = vi.fn(() => ({ single: notebooksSingleMock }));
    const notebooksInMock = vi.fn(() => ({ eq: notebooksEqMock }));
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    embedTextMock.mockResolvedValue([0.1, 0.2, 0.3]);
    searchNotebookChunksMock.mockResolvedValue([
      {
        id: "chunk-1",
        sourceId: "source-1",
        notebookId: "notebook-1",
        chunkIndex: 0,
        chunkText: "Revenue grew 20% year over year.",
        metadata: { title: "Q1 report" },
        similarity: 0.92
      }
    ]);
    buildGroundedPromptMock.mockReturnValue("prompt-body");
    generateTextMock.mockResolvedValue({ text: "Revenue grew 20% year over year [chunk-1].", provider: "openai", model: "gpt-4.1-mini" });
    persistChatArtifactsMock.mockResolvedValue(undefined);
    const { POST } = await import("@/app/api/notebooks/[notebookId]/chat/route");

    const response = (await POST(new Request("http://localhost/api/notebooks/notebook-1/chat", {
      method: "POST",
      body: JSON.stringify({ message: "How did revenue change?" }),
      headers: { "content-type": "application/json" }
    }), { params: Promise.resolve({ notebookId: "notebook-1" }) }))!;

    expect(embedTextMock).toHaveBeenCalledWith("How did revenue change?");
    expect(searchNotebookChunksMock).toHaveBeenCalledWith(expect.anything(), "notebook-1", [0.1, 0.2, 0.3]);
    expect(buildGroundedPromptMock).toHaveBeenCalledWith({
      question: "How did revenue change?",
      chunks: [
        {
          id: "chunk-1",
          sourceId: "source-1",
          notebookId: "notebook-1",
          chunkIndex: 0,
          chunkText: "Revenue grew 20% year over year.",
          metadata: { title: "Q1 report" },
          similarity: 0.92
        }
      ]
    });
    expect(createLlmRouterMock).toHaveBeenCalledTimes(1);
    expect(generateTextMock).toHaveBeenCalledWith({ prompt: "prompt-body", task: "answer" });
    expect(persistChatArtifactsMock).toHaveBeenCalledWith({
      supabase: expect.anything(),
      notebookId: "notebook-1",
      question: "How did revenue change?",
      answer: "Revenue grew 20% year over year [chunk-1].",
      citations: [
        {
          chunkId: "chunk-1",
          quote: "Revenue grew 20% year over year.",
          relevanceScore: 0.92
        }
      ],
      modelRun: {
        provider: "openai",
        model: "gpt-4.1-mini",
        latencyMs: expect.any(Number),
        success: true,
        errorCode: null
      }
    });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      answer: "Revenue grew 20% year over year [chunk-1].",
      citations: [
        {
          chunkId: "chunk-1",
          quote: "Revenue grew 20% year over year.",
          relevanceScore: 0.92
        }
      ]
    });
  });

  it("returns fallback answer when retrieval yields no usable chunks", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const workspacesOrderMock = vi.fn().mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const notebooksSingleMock = vi.fn().mockResolvedValue({ data: { id: "notebook-1" }, error: null });
    const notebooksEqMock = vi.fn(() => ({ single: notebooksSingleMock }));
    const notebooksInMock = vi.fn(() => ({ eq: notebooksEqMock }));
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    embedTextMock.mockResolvedValue([0.1, 0.2, 0.3]);
    searchNotebookChunksMock.mockResolvedValue([]);
    const { POST } = await import("@/app/api/notebooks/[notebookId]/chat/route");

    const response = (await POST(new Request("http://localhost/api/notebooks/notebook-1/chat", {
      method: "POST",
      body: JSON.stringify({ message: "How did revenue change?" }),
      headers: { "content-type": "application/json" }
    }), { params: Promise.resolve({ notebookId: "notebook-1" }) }))!;

    expect(buildGroundedPromptMock).not.toHaveBeenCalled();
    expect(generateTextMock).not.toHaveBeenCalled();
    expect(persistChatArtifactsMock).not.toHaveBeenCalled();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      answer: "I do not have enough information in this notebook to answer that.",
      citations: []
    });
  });

  it("keeps successful answers when telemetry persistence fails", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const workspacesOrderMock = vi.fn().mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const notebooksSingleMock = vi.fn().mockResolvedValue({ data: { id: "notebook-1" }, error: null });
    const notebooksEqMock = vi.fn(() => ({ single: notebooksSingleMock }));
    const notebooksInMock = vi.fn(() => ({ eq: notebooksEqMock }));
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    embedTextMock.mockResolvedValue([0.1, 0.2, 0.3]);
    searchNotebookChunksMock.mockResolvedValue([]);
    buildGroundedPromptMock.mockReturnValue("prompt-body");
    generateTextMock.mockResolvedValue({ text: "No evidence found.", provider: "gemini", model: "gemini-2.5-pro" });
    persistChatArtifactsMock.mockRejectedValue(new Error("insert failed"));
    const { POST } = await import("@/app/api/notebooks/[notebookId]/chat/route");

    const response = (await POST(new Request("http://localhost/api/notebooks/notebook-1/chat", {
      method: "POST",
      body: JSON.stringify({ message: "How did revenue change?" }),
      headers: { "content-type": "application/json" }
    }), { params: Promise.resolve({ notebookId: "notebook-1" }) }))!;

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      answer: "I do not have enough information in this notebook to answer that.",
      citations: []
    });
  });

  it("returns 500 on backend failures", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const workspacesOrderMock = vi.fn().mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const notebooksSingleMock = vi.fn().mockResolvedValue({ data: { id: "notebook-1" }, error: null });
    const notebooksEqMock = vi.fn(() => ({ single: notebooksSingleMock }));
    const notebooksInMock = vi.fn(() => ({ eq: notebooksEqMock }));
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    embedTextMock.mockRejectedValue(new Error("embedding failed"));
    const { POST } = await import("@/app/api/notebooks/[notebookId]/chat/route");

    const response = (await POST(new Request("http://localhost/api/notebooks/notebook-1/chat", {
      method: "POST",
      body: JSON.stringify({ message: "How did revenue change?" }),
      headers: { "content-type": "application/json" }
    }), { params: Promise.resolve({ notebookId: "notebook-1" }) }))!;

    expect(response.status).toBe(500);
    expect(persistChatArtifactsMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ error: "Something went wrong" });
  });
});
