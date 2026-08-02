/**
 * purpose: Verify notebook detail page rendering for workspace sources and grounded chat states.
 * callers: Vitest unit suite.
 * deps: react, react-dom/server, vitest, @/lib/db/server, and @/components/notebooks/notebook-workspace.
 * API: Exercises app/(app)/notebooks/[notebookId]/page server component rendering.
 * side effects: Mocks server-only dependencies during module evaluation.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authGetUserMock = vi.fn(async () => ({ data: { user: { id: "user-123" } }, error: null }));
const workspacesOrderMock = vi.fn();
const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock }));
const workspacesSelectMock = vi.fn(() => ({ eq: workspacesEqMock }));
const notebookSingleMock = vi.fn();
const notebookEqMock = vi.fn(() => ({ single: notebookSingleMock }));
const notebookInMock = vi.fn(() => ({ eq: notebookEqMock }));
const notebookSelectMock = vi.fn(() => ({ in: notebookInMock }));
const sourcesOrderMock = vi.fn();
const sourcesEqMock = vi.fn(() => ({ order: sourcesOrderMock }));
const sourcesSelectMock = vi.fn(() => ({ eq: sourcesEqMock }));
const notebookWorkspaceMock = vi.fn(({ notebook, initialSources }: { notebook: { id: string; title: string }; initialSources: Array<{ id: string }> }) => (
  <div data-notebook-id={notebook.id} data-source-count={initialSources.length}>Notebook workspace</div>
));
const createSupabaseServerClientMock = vi.fn(async () => ({
  auth: { getUser: authGetUserMock },
  from: (table: string) => {
    if (table === "workspaces") {
      return { select: workspacesSelectMock };
    }

    if (table === "notebooks") {
      return { select: notebookSelectMock };
    }

    if (table === "sources") {
      return { select: sourcesSelectMock };
    }

    throw new Error(`Unexpected table: ${table}`);
  }
}));

vi.mock("@/lib/db/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock
}));

vi.mock("@/components/notebooks/notebook-workspace", () => ({
  NotebookWorkspace: notebookWorkspaceMock
}));

describe("NotebookDetailPage", () => {
  beforeEach(() => {
    vi.resetModules();
    createSupabaseServerClientMock.mockClear();
    authGetUserMock.mockReset();
    authGetUserMock.mockResolvedValue({ data: { user: { id: "user-123" } }, error: null });
    workspacesSelectMock.mockClear();
    workspacesEqMock.mockClear();
    workspacesOrderMock.mockReset();
    notebookSelectMock.mockClear();
    notebookInMock.mockClear();
    notebookEqMock.mockClear();
    notebookSingleMock.mockReset();
    sourcesSelectMock.mockClear();
    sourcesEqMock.mockClear();
    sourcesOrderMock.mockReset();
    notebookWorkspaceMock.mockClear();
  });

  it("renders the notebook workspace with owned notebook and sources", async () => {
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    notebookSingleMock.mockResolvedValue({
      data: {
        id: "notebook-1",
        title: "Research notes",
        workspace_id: "workspace-1",
        created_at: "2026-04-23T03:00:00.000Z",
        updated_at: "2026-04-23T04:00:00.000Z"
      },
      error: null
    });
    sourcesOrderMock.mockResolvedValue({
      data: [
        {
          id: "source-1",
          notebook_id: "notebook-1",
          type: "pdf",
          title: "brief.pdf",
          storage_path: "sources/brief.pdf",
          status: "indexed",
          created_at: "2026-04-23T03:10:00.000Z",
          updated_at: "2026-04-23T03:20:00.000Z"
        }
      ],
      error: null
    });
    const { default: NotebookDetailPage } = await import("@/app/(app)/notebooks/[notebookId]/page");

    const markup = renderToStaticMarkup(await NotebookDetailPage({ params: Promise.resolve({ notebookId: "notebook-1" }) }));

    expect(markup).toContain("Notebook workspace");
    expect(workspacesEqMock).toHaveBeenCalledWith("user_id", "user-123");
    expect(notebookInMock).toHaveBeenCalledWith("workspace_id", ["workspace-1"]);
    expect(notebookEqMock).toHaveBeenCalledWith("id", "notebook-1");
    expect(sourcesEqMock).toHaveBeenCalledWith("notebook_id", "notebook-1");
    expect(notebookWorkspaceMock).toHaveBeenCalledWith(
      {
        notebook: {
          id: "notebook-1",
          title: "Research notes",
          workspaceId: "workspace-1",
          createdAt: "2026-04-23T03:00:00.000Z",
          updatedAt: "2026-04-23T04:00:00.000Z"
        },
        initialSources: [
          {
            id: "source-1",
            notebookId: "notebook-1",
            type: "pdf",
            title: "brief.pdf",
            storagePath: "sources/brief.pdf",
            status: "indexed",
            createdAt: "2026-04-23T03:10:00.000Z",
            updatedAt: "2026-04-23T03:20:00.000Z"
          }
        ]
      },
      undefined
    );
  });

  it("renders a not found panel when the notebook is not owned by the caller", async () => {
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    notebookSingleMock.mockResolvedValue({ data: null, error: { message: "not found" } });
    const { default: NotebookDetailPage } = await import("@/app/(app)/notebooks/[notebookId]/page");

    const markup = renderToStaticMarkup(await NotebookDetailPage({ params: Promise.resolve({ notebookId: "missing" }) }));

    expect(markup).toContain("Notebook not found");
    expect(notebookWorkspaceMock).not.toHaveBeenCalled();
  });
});
