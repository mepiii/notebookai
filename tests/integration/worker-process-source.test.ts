/**
 * purpose: Verify worker source processing plus source route auth, ownership scoping, listing, and queued upload creation.
 * callers: Vitest integration suite.
 * deps: vitest plus mocked worker, Supabase server, and storage helper modules.
 * API: Exercises processSourceJob, shouldRetrySource, and GET/POST handlers in app/api/notebooks/[notebookId]/sources/route.
 * side effects: Mocks global fetch and route-level database/storage interactions.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { processSourceJob } from "@/worker/jobs/process-source";
import { shouldRetrySource } from "@/worker/jobs/retry-source";

const fetchMock = vi.fn();

vi.stubGlobal("fetch", fetchMock);

const getUserMock = vi.fn();
const workspacesSelectMock = vi.fn();
const workspacesEqMock = vi.fn();
const workspacesOrderMock = vi.fn();
const notebooksSelectMock = vi.fn();
const notebooksInMock = vi.fn();
const notebooksEqMock = vi.fn();
const notebooksSingleMock = vi.fn();
const sourcesSelectMock = vi.fn();
const sourcesEqMock = vi.fn();
const sourcesOrderMock = vi.fn();
const sourcesInsertMock = vi.fn();
const sourcesInsertSelectMock = vi.fn();
const sourcesInsertSingleMock = vi.fn();
const uploadSourceFileMock = vi.fn();

const createSupabaseServerClientMock = vi.fn(async () => ({
  auth: { getUser: getUserMock },
  from: (table: string) => {
    if (table === "workspaces") {
      return { select: workspacesSelectMock };
    }

    if (table === "notebooks") {
      return { select: notebooksSelectMock };
    }

    if (table === "sources") {
      return { select: sourcesSelectMock, insert: sourcesInsertMock };
    }

    throw new Error(`Unexpected table: ${table}`);
  }
}));

vi.mock("@/lib/db/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock
}));

vi.mock("@/lib/storage", () => ({
  uploadSourceFile: uploadSourceFileMock
}));

describe("notebook sources API", () => {
  describe("processSourceJob", () => {
    it("parses trimmed text and returns ordered 300-character chunks", async () => {
      const body = `  ${"a".repeat(300)}${"b".repeat(300)}${"c".repeat(25)}  `;

      await expect(processSourceJob({ type: "text", body })).resolves.toEqual({
        text: `${"a".repeat(300)}${"b".repeat(300)}${"c".repeat(25)}`,
        chunks: ["a".repeat(300), "b".repeat(300), "c".repeat(25)]
      });
    });

    it("parses pdf buffers and returns ordered 300-character chunks", async () => {
      const body = Buffer.from(`  ${"p".repeat(300)}${"q".repeat(12)}  `);

      await expect(processSourceJob({ type: "pdf", body })).resolves.toEqual({
        text: `${"p".repeat(300)}${"q".repeat(12)}`,
        chunks: ["p".repeat(300), "q".repeat(12)]
      });
    });

    it("fetches url sources and returns ordered 300-character chunks", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        text: async () => `  ${"u".repeat(300)}${"v".repeat(5)}  `
      });

      await expect(processSourceJob({ type: "url", body: "https://example.com/report" })).resolves.toEqual({
        text: `${"u".repeat(300)}${"v".repeat(5)}`,
        chunks: ["u".repeat(300), "v".repeat(5)]
      });
      expect(fetchMock).toHaveBeenCalledWith("https://example.com/report");
    });
  });

  describe("shouldRetrySource", () => {
    it("retries fewer than three attempts", () => {
      expect(shouldRetrySource(0)).toBe(true);
      expect(shouldRetrySource(2)).toBe(true);
    });

    it("stops retrying at three attempts", () => {
      expect(shouldRetrySource(3)).toBe(false);
      expect(shouldRetrySource(4)).toBe(false);
    });
  });

  beforeEach(() => {
    vi.resetModules();
    fetchMock.mockReset();
    getUserMock.mockReset();
    workspacesSelectMock.mockReset();
    workspacesEqMock.mockReset();
    workspacesOrderMock.mockReset();
    notebooksSelectMock.mockReset();
    notebooksInMock.mockReset();
    notebooksEqMock.mockReset();
    notebooksSingleMock.mockReset();
    sourcesSelectMock.mockReset();
    sourcesEqMock.mockReset();
    sourcesOrderMock.mockReset();
    sourcesInsertMock.mockReset();
    sourcesInsertSelectMock.mockReset();
    sourcesInsertSingleMock.mockReset();
    uploadSourceFileMock.mockReset();
  });

  it("returns 401 for unauthenticated source listing requests", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });
    const { GET } = await import("@/app/api/notebooks/[notebookId]/sources/route");

    const response = (await GET(new Request("http://localhost"), { params: Promise.resolve({ notebookId: "notebook-1" }) }))!;

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("lists sources only for a caller-owned notebook", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    notebooksSingleMock.mockResolvedValue({ data: { id: "notebook-1" }, error: null });
    notebooksEqMock.mockReturnValue({ single: notebooksSingleMock });
    notebooksInMock.mockReturnValue({ eq: notebooksEqMock });
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    sourcesOrderMock.mockResolvedValue({
      data: [
        {
          id: "source-1",
          notebook_id: "notebook-1",
          type: "pdf",
          title: "Plan.pdf",
          storage_path: "notebook-1/plan.pdf",
          status: "queued",
          created_at: "2026-04-23T05:00:00.000Z",
          updated_at: "2026-04-23T05:00:00.000Z"
        }
      ],
      error: null
    });
    sourcesEqMock.mockReturnValue({ order: sourcesOrderMock });
    sourcesSelectMock.mockReturnValue({ eq: sourcesEqMock });
    const { GET } = await import("@/app/api/notebooks/[notebookId]/sources/route");

    const response = (await GET(new Request("http://localhost"), { params: Promise.resolve({ notebookId: "notebook-1" }) }))!;

    expect(response.status).toBe(200);
    expect(workspacesEqMock).toHaveBeenCalledWith("user_id", "user-1");
    expect(notebooksInMock).toHaveBeenCalledWith("workspace_id", ["workspace-1"]);
    expect(notebooksEqMock).toHaveBeenCalledWith("id", "notebook-1");
    expect(sourcesEqMock).toHaveBeenCalledWith("notebook_id", "notebook-1");
    await expect(response.json()).resolves.toEqual({
      sources: [
        {
          id: "source-1",
          notebookId: "notebook-1",
          type: "pdf",
          title: "Plan.pdf",
          storagePath: "notebook-1/plan.pdf",
          status: "queued",
          createdAt: "2026-04-23T05:00:00.000Z",
          updatedAt: "2026-04-23T05:00:00.000Z"
        }
      ]
    });
  });

  it("returns 404 when listing a notebook outside caller ownership", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    notebooksSingleMock.mockResolvedValue({ data: null, error: { message: "not found" } });
    notebooksEqMock.mockReturnValue({ single: notebooksSingleMock });
    notebooksInMock.mockReturnValue({ eq: notebooksEqMock });
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    const { GET } = await import("@/app/api/notebooks/[notebookId]/sources/route");

    const response = (await GET(new Request("http://localhost"), { params: Promise.resolve({ notebookId: "notebook-9" }) }))!;

    expect(response.status).toBe(404);
    expect(sourcesSelectMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ error: "Notebook not found" });
  });

  it("creates a queued source row for an uploaded caller-owned notebook file", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    notebooksSingleMock.mockResolvedValue({ data: { id: "notebook-1" }, error: null });
    notebooksEqMock.mockReturnValue({ single: notebooksSingleMock });
    notebooksInMock.mockReturnValue({ eq: notebooksEqMock });
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    uploadSourceFileMock.mockResolvedValue({ path: "notebook-1/1713840000000-plan.pdf" });
    sourcesInsertSingleMock.mockResolvedValue({
      data: {
        id: "source-9",
        notebook_id: "notebook-1",
        type: "pdf",
        title: "Plan.pdf",
        storage_path: "notebook-1/1713840000000-plan.pdf",
        status: "queued",
        created_at: "2026-04-23T06:00:00.000Z",
        updated_at: "2026-04-23T06:00:00.000Z"
      },
      error: null
    });
    sourcesInsertSelectMock.mockReturnValue({ single: sourcesInsertSingleMock });
    sourcesInsertMock.mockReturnValue({ select: sourcesInsertSelectMock });
    const { POST } = await import("@/app/api/notebooks/[notebookId]/sources/route");
    const formData = new FormData();
    formData.append("file", new File(["pdf-bytes"], "Plan.pdf", { type: "application/pdf" }));

    const response = (await POST(new Request("http://localhost", { method: "POST", body: formData }), {
      params: Promise.resolve({ notebookId: "notebook-1" })
    }))!;

    expect(response.status).toBe(201);
    expect(uploadSourceFileMock).toHaveBeenCalledWith(expect.anything(), {
      file: expect.any(File),
      notebookId: "notebook-1"
    });
    expect(sourcesInsertMock).toHaveBeenCalledWith({
      notebook_id: "notebook-1",
      status: "queued",
      storage_path: "notebook-1/1713840000000-plan.pdf",
      title: "Plan.pdf",
      type: "pdf"
    });
    await expect(response.json()).resolves.toEqual({
      source: {
        id: "source-9",
        notebookId: "notebook-1",
        type: "pdf",
        title: "Plan.pdf",
        storagePath: "notebook-1/1713840000000-plan.pdf",
        status: "queued",
        createdAt: "2026-04-23T06:00:00.000Z",
        updatedAt: "2026-04-23T06:00:00.000Z"
      }
    });
  });

  it("rejects empty source uploads", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    notebooksSingleMock.mockResolvedValue({ data: { id: "notebook-1" }, error: null });
    notebooksEqMock.mockReturnValue({ single: notebooksSingleMock });
    notebooksInMock.mockReturnValue({ eq: notebooksEqMock });
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    const { POST } = await import("@/app/api/notebooks/[notebookId]/sources/route");
    const formData = new FormData();
    formData.append("file", new File([""], "notes.txt", { type: "text/plain" }));

    const response = (await POST(new Request("http://localhost", { method: "POST", body: formData }), {
      params: Promise.resolve({ notebookId: "notebook-1" })
    }))!;

    expect(response.status).toBe(400);
    expect(uploadSourceFileMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ error: "File is empty" });
  });

  it("rejects unsupported source types", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    notebooksSingleMock.mockResolvedValue({ data: { id: "notebook-1" }, error: null });
    notebooksEqMock.mockReturnValue({ single: notebooksSingleMock });
    notebooksInMock.mockReturnValue({ eq: notebooksEqMock });
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    const { POST } = await import("@/app/api/notebooks/[notebookId]/sources/route");
    const formData = new FormData();
    formData.append("file", new File(["binary"], "archive.zip", { type: "application/zip" }));

    const response = (await POST(new Request("http://localhost", { method: "POST", body: formData }), {
      params: Promise.resolve({ notebookId: "notebook-1" })
    }))!;

    expect(response.status).toBe(400);
    expect(uploadSourceFileMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ error: "Unsupported file type" });
  });

  it("rejects source creation without an uploaded file", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    notebooksSingleMock.mockResolvedValue({ data: { id: "notebook-1" }, error: null });
    notebooksEqMock.mockReturnValue({ single: notebooksSingleMock });
    notebooksInMock.mockReturnValue({ eq: notebooksEqMock });
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    const { POST } = await import("@/app/api/notebooks/[notebookId]/sources/route");

    const response = (await POST(new Request("http://localhost", { method: "POST", body: new FormData() }), {
      params: Promise.resolve({ notebookId: "notebook-1" })
    }))!;

    expect(response.status).toBe(400);
    expect(uploadSourceFileMock).not.toHaveBeenCalled();
    expect(sourcesInsertMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ error: "File is required" });
  });
});
