/**
 * purpose: Verify notebook CRUD list/create API auth, validation, ownership scoping, and failure handling.
 * callers: Vitest integration suite.
 * deps: vitest and mocked Supabase server client.
 * API: Exercises GET and POST handlers in app/api/notebooks/route.
 * side effects: Mocks module state for route-level database access.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const getUserMock = vi.fn();
const notebooksSelectMock = vi.fn();
const notebooksInsertMock = vi.fn();
const workspacesSelectMock = vi.fn();
const workspacesInsertMock = vi.fn();
const notebooksInMock = vi.fn();
const notebooksOrderMock = vi.fn();
const workspacesEqMock = vi.fn();
const workspacesOrderMock = vi.fn();
const workspacesLimitMock = vi.fn();
const createSupabaseServerClientMock = vi.fn(async () => ({
  auth: { getUser: getUserMock },
  from: (table: string) => {
    if (table === "notebooks") {
      return {
        select: notebooksSelectMock,
        insert: notebooksInsertMock
      };
    }

    if (table === "workspaces") {
      return {
        select: workspacesSelectMock,
        insert: workspacesInsertMock
      };
    }

    throw new Error(`Unexpected table: ${table}`);
  }
}));

vi.mock("@/lib/db/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock
}));

describe("notebooks API", () => {
  beforeEach(() => {
    vi.resetModules();
    getUserMock.mockReset();
    notebooksSelectMock.mockReset();
    notebooksInsertMock.mockReset();
    workspacesSelectMock.mockReset();
    workspacesInsertMock.mockReset();
    notebooksInMock.mockReset();
    notebooksOrderMock.mockReset();
    workspacesEqMock.mockReset();
    workspacesOrderMock.mockReset();
    workspacesLimitMock.mockReset();
  });

  it("returns 401 for unauthenticated list requests", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });
    const { GET } = await import("@/app/api/notebooks/route");

    const response = (await GET())!;

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("returns notebooks scoped to the authenticated user's workspaces newest first", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }, { id: "workspace-2" }], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    notebooksOrderMock.mockResolvedValue({
      data: [
        {
          id: "notebook-2",
          title: "Recent notebook",
          workspace_id: "workspace-1",
          created_at: "2026-04-23T02:00:00.000Z",
          updated_at: "2026-04-23T02:30:00.000Z"
        }
      ],
      error: null
    });
    notebooksInMock.mockReturnValue({ order: notebooksOrderMock });
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    const { GET } = await import("@/app/api/notebooks/route");

    const response = (await GET())!;

    expect(response.status).toBe(200);
    expect(workspacesSelectMock).toHaveBeenCalledWith("id");
    expect(workspacesEqMock).toHaveBeenCalledWith("user_id", "user-1");
    expect(workspacesOrderMock).toHaveBeenCalledWith("created_at", { ascending: true });
    expect(workspacesLimitMock).not.toHaveBeenCalled();
    expect(notebooksSelectMock).toHaveBeenCalledWith("id,title,workspace_id,created_at,updated_at");
    expect(notebooksInMock).toHaveBeenCalledWith("workspace_id", ["workspace-1", "workspace-2"]);
    await expect(response.json()).resolves.toEqual({
      notebooks: [
        {
          id: "notebook-2",
          title: "Recent notebook",
          workspaceId: "workspace-1",
          createdAt: "2026-04-23T02:00:00.000Z",
          updatedAt: "2026-04-23T02:30:00.000Z"
        }
      ]
    });
  });

  it("returns an empty notebook list when the user owns no workspaces", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const { GET } = await import("@/app/api/notebooks/route");

    const response = (await GET())!;

    expect(response.status).toBe(200);
    expect(notebooksSelectMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ notebooks: [] });
  });

  it("returns 500 when workspace lookup for notebook listing fails", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: null, error: { message: "workspace select failed" } });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const { GET } = await import("@/app/api/notebooks/route");

    const response = (await GET())!;

    expect(response.status).toBe(500);
    expect(notebooksSelectMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({ error: "Something went wrong" });
  });

  it("returns 500 when workspace-scoped notebook listing fails", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    notebooksOrderMock.mockResolvedValue({ data: null, error: { message: "boom" } });
    notebooksInMock.mockReturnValue({ order: notebooksOrderMock });
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock });
    const { GET } = await import("@/app/api/notebooks/route");

    const response = (await GET())!;

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: "Something went wrong" });
  });

  it("does not query notebooks by a nonexistent notebook user_id column", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    workspacesEqMock.mockReturnValue({ order: workspacesOrderMock });
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    notebooksOrderMock.mockResolvedValue({ data: [], error: null });
    notebooksInMock.mockReturnValue({ order: notebooksOrderMock });
    const eqOnNotebooksMock = vi.fn();
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock, eq: eqOnNotebooksMock });
    const { GET } = await import("@/app/api/notebooks/route");

    const response = (await GET())!;

    expect(response.status).toBe(200);
    expect(eqOnNotebooksMock).not.toHaveBeenCalled();
  });


  it("rejects blank notebook titles", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const { POST } = await import("@/app/api/notebooks/route");

    const response = (await POST(new Request("http://localhost/api/notebooks", {
      method: "POST",
      body: JSON.stringify({ title: "   " }),
      headers: { "content-type": "application/json" }
    })))!;

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "Title is required" });
  });

  it("creates a notebook in the existing workspace", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const workspacesLimitMock = vi.fn().mockResolvedValue({
      data: [{ id: "workspace-1" }],
      error: null
    });
    const workspacesOrderMock = vi.fn(() => ({ limit: workspacesLimitMock }));
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const notebooksSingleMock = vi.fn().mockResolvedValue({
      data: {
        id: "notebook-1",
        title: "Research",
        workspace_id: "workspace-1",
        created_at: "2026-04-23T03:00:00.000Z",
        updated_at: "2026-04-23T03:00:00.000Z"
      },
      error: null
    });
    const notebooksSelectMockForInsert = vi.fn(() => ({ single: notebooksSingleMock }));
    notebooksInsertMock.mockReturnValue({ select: notebooksSelectMockForInsert });
    const { POST } = await import("@/app/api/notebooks/route");

    const response = (await POST(new Request("http://localhost/api/notebooks", {
      method: "POST",
      body: JSON.stringify({ title: "  Research  " }),
      headers: { "content-type": "application/json" }
    })))!;

    expect(workspacesEqMock).toHaveBeenCalledWith("user_id", "user-1");
    expect(workspacesInsertMock).not.toHaveBeenCalled();
    expect(notebooksInsertMock).toHaveBeenCalledWith({ title: "Research", workspace_id: "workspace-1" });
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      notebook: {
        id: "notebook-1",
        title: "Research",
        workspaceId: "workspace-1",
        createdAt: "2026-04-23T03:00:00.000Z",
        updatedAt: "2026-04-23T03:00:00.000Z"
      }
    });
  });

  it("creates a personal workspace before the first notebook", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const workspacesLimitMock = vi.fn().mockResolvedValue({ data: [], error: null });
    const workspacesOrderMock = vi.fn(() => ({ limit: workspacesLimitMock }));
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const createdWorkspaceSingleMock = vi.fn().mockResolvedValue({ data: { id: "workspace-9" }, error: null });
    const createdWorkspaceSelectMock = vi.fn(() => ({ single: createdWorkspaceSingleMock }));
    workspacesInsertMock.mockReturnValue({ select: createdWorkspaceSelectMock });
    const notebooksSingleMock = vi.fn().mockResolvedValue({
      data: {
        id: "notebook-9",
        title: "First notebook",
        workspace_id: "workspace-9",
        created_at: "2026-04-23T04:00:00.000Z",
        updated_at: "2026-04-23T04:00:00.000Z"
      },
      error: null
    });
    const notebooksSelectMockForInsert = vi.fn(() => ({ single: notebooksSingleMock }));
    notebooksInsertMock.mockReturnValue({ select: notebooksSelectMockForInsert });
    const { POST } = await import("@/app/api/notebooks/route");

    const response = (await POST(new Request("http://localhost/api/notebooks", {
      method: "POST",
      body: JSON.stringify({ title: "First notebook" }),
      headers: { "content-type": "application/json" }
    })))!;

    expect(workspacesInsertMock).toHaveBeenCalledWith({ name: "Personal", user_id: "user-1" });
    expect(notebooksInsertMock).toHaveBeenCalledWith({ title: "First notebook", workspace_id: "workspace-9" });
    expect(response.status).toBe(201);
  });

  it("returns 500 when workspace lookup fails", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const workspacesLimitMock = vi.fn().mockResolvedValue({ data: null, error: { message: "workspace select failed" } });
    const workspacesOrderMock = vi.fn(() => ({ limit: workspacesLimitMock }));
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const { POST } = await import("@/app/api/notebooks/route");

    const response = (await POST(new Request("http://localhost/api/notebooks", {
      method: "POST",
      body: JSON.stringify({ title: "Research" }),
      headers: { "content-type": "application/json" }
    })))!;

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: "Something went wrong" });
  });

  it("retries workspace lookup when personal workspace creation conflicts", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const firstLookup = vi.fn().mockResolvedValueOnce({ data: [], error: null }).mockResolvedValueOnce({ data: [{ id: "workspace-2" }], error: null });
    const workspacesOrderMock = vi.fn(() => ({ limit: firstLookup }));
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const createdWorkspaceSingleMock = vi.fn().mockResolvedValue({ data: null, error: { code: "23505", message: "duplicate key" } });
    const createdWorkspaceSelectMock = vi.fn(() => ({ single: createdWorkspaceSingleMock }));
    workspacesInsertMock.mockReturnValue({ select: createdWorkspaceSelectMock });
    const notebooksSingleMock = vi.fn().mockResolvedValue({
      data: {
        id: "notebook-2",
        title: "Retry create",
        workspace_id: "workspace-2",
        created_at: "2026-04-23T04:30:00.000Z",
        updated_at: "2026-04-23T04:30:00.000Z"
      },
      error: null
    });
    notebooksInsertMock.mockReturnValue({ select: vi.fn(() => ({ single: notebooksSingleMock })) });
    const { POST } = await import("@/app/api/notebooks/route");

    const response = (await POST(new Request("http://localhost/api/notebooks", {
      method: "POST",
      body: JSON.stringify({ title: "Retry create" }),
      headers: { "content-type": "application/json" }
    })))!;

    expect(firstLookup).toHaveBeenCalledTimes(2);
    expect(response.status).toBe(201);
    expect(notebooksInsertMock).toHaveBeenCalledWith({ title: "Retry create", workspace_id: "workspace-2" });
  });

  it("returns 500 when notebook insert fails", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const workspacesLimitMock = vi.fn().mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    const workspacesOrderMock = vi.fn(() => ({ limit: workspacesLimitMock }));
    const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
    workspacesSelectMock.mockReturnValue({ eq: workspacesEqMock });
    const notebooksSingleMock = vi.fn().mockResolvedValue({ data: null, error: { message: "insert failed" } });
    const notebooksSelectMockForInsert = vi.fn(() => ({ single: notebooksSingleMock }));
    notebooksInsertMock.mockReturnValue({ select: notebooksSelectMockForInsert });
    const { POST } = await import("@/app/api/notebooks/route");

    const response = (await POST(new Request("http://localhost/api/notebooks", {
      method: "POST",
      body: JSON.stringify({ title: "Research" }),
      headers: { "content-type": "application/json" }
    })))!;

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: "Something went wrong" });
  });
});
