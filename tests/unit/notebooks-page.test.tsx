/**
 * purpose: Verify notebook page rendering for successful and failed backend reads.
 * callers: Vitest unit suite.
 * deps: react, react-dom/server, vitest, @/lib/db/server, and @/components/notebooks/notebook-list.
 * API: Exercises app/(app)/notebooks/page server component rendering.
 * side effects: Mocks server-only dependencies during module evaluation.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";

const notebooksOrderMock = vi.fn();
const notebooksInMock = vi.fn(() => ({ order: notebooksOrderMock })) as Mock;
const notebooksSelectMock = vi.fn(() => ({ in: notebooksInMock })) as Mock;
const workspacesLimitMock = vi.fn();
const workspacesOrderMock = vi.fn(() => ({ limit: workspacesLimitMock })) as Mock;
const workspacesEqMock = vi.fn(() => ({ order: workspacesOrderMock })) as Mock;
const workspacesSelectMock = vi.fn(() => ({ eq: workspacesEqMock })) as Mock;
const authGetUserMock = vi.fn<() => Promise<{ data: { user: { id: string } | null }; error: { message: string } | null }>>(async () => ({
  data: { user: { id: "user-123" } },
  error: null
}));
const createSupabaseServerClientMock = vi.fn(async () => ({
  auth: { getUser: authGetUserMock },
  from: (table: string) => {
    if (table === "notebooks") {
      return { select: notebooksSelectMock };
    }

    if (table === "workspaces") {
      return { select: workspacesSelectMock };
    }

    throw new Error(`Unexpected table: ${table}`);
  }
}));
const notebookListMock = vi.fn(({ initialNotebooks }: { initialNotebooks: Array<{ id: string }> }) => (
  <div data-count={initialNotebooks.length}>Notebook list</div>
));

vi.mock("@/lib/db/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock
}));

vi.mock("@/components/notebooks/notebook-list", () => ({
  NotebookList: notebookListMock
}));

describe("NotebooksPage", () => {
  beforeEach(() => {
    vi.resetModules();
    createSupabaseServerClientMock.mockClear();
    authGetUserMock.mockReset();
    authGetUserMock.mockResolvedValue({ data: { user: { id: "user-123" } }, error: null });
    notebooksSelectMock.mockClear();
    notebooksInMock.mockClear();
    notebooksOrderMock.mockReset();
    workspacesSelectMock.mockClear();
    workspacesEqMock.mockClear();
    workspacesOrderMock.mockClear();
    workspacesLimitMock.mockReset();
    notebookListMock.mockClear();
  });

  it("passes notebook rows scoped through owned workspaces to the list", async () => {
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }, { id: "workspace-2" }], error: null });
    notebooksOrderMock.mockResolvedValue({
      data: [
        {
          id: "notebook-1",
          title: "Research",
          workspace_id: "workspace-1",
          created_at: "2026-04-23T02:00:00.000Z",
          updated_at: "2026-04-23T02:30:00.000Z"
        }
      ],
      error: null
    });
    const { default: NotebooksPage } = await import("@/app/(app)/notebooks/page");

    const markup = renderToStaticMarkup(await NotebooksPage());

    expect(authGetUserMock).toHaveBeenCalledTimes(1);
    expect(workspacesEqMock).toHaveBeenCalledWith("user_id", "user-123");
    expect(workspacesOrderMock).toHaveBeenCalledWith("created_at", { ascending: true });
    expect(notebooksInMock).toHaveBeenCalledWith("workspace_id", ["workspace-1", "workspace-2"]);
    expect(markup).toContain("Notebooks");
    expect(notebookListMock).toHaveBeenCalledWith({
      initialNotebooks: [
        {
          id: "notebook-1",
          title: "Research",
          workspaceId: "workspace-1",
          createdAt: "2026-04-23T02:00:00.000Z",
          updatedAt: "2026-04-23T02:30:00.000Z"
        }
      ]
    }, undefined);
  });

  it("renders an empty list when the user owns no workspaces", async () => {
    workspacesOrderMock.mockResolvedValue({ data: [], error: null });
    const { default: NotebooksPage } = await import("@/app/(app)/notebooks/page");

    const markup = renderToStaticMarkup(await NotebooksPage());

    expect(markup).toContain("Notebooks");
    expect(notebooksSelectMock).not.toHaveBeenCalled();
    expect(notebookListMock).toHaveBeenCalledWith({ initialNotebooks: [] }, undefined);
  });

  it("renders an error panel when auth lookup fails", async () => {
    authGetUserMock.mockResolvedValue({ data: { user: null }, error: { message: "Unauthorized" } });
    const { default: NotebooksPage } = await import("@/app/(app)/notebooks/page");

    const markup = renderToStaticMarkup(await NotebooksPage());

    expect(workspacesSelectMock).not.toHaveBeenCalled();
    expect(markup).toContain("Could not load notebooks");
    expect(notebookListMock).not.toHaveBeenCalled();
  });

  it("renders an error panel when no authenticated user exists", async () => {
    authGetUserMock.mockResolvedValue({ data: { user: null }, error: null });
    const { default: NotebooksPage } = await import("@/app/(app)/notebooks/page");

    const markup = renderToStaticMarkup(await NotebooksPage());

    expect(workspacesSelectMock).not.toHaveBeenCalled();
    expect(markup).toContain("Could not load notebooks");
    expect(notebookListMock).not.toHaveBeenCalled();
  });

  it("does not fall back to the literal current user id", async () => {
    authGetUserMock.mockResolvedValue({ data: { user: { id: "auth-user-9" } }, error: null });
    workspacesOrderMock.mockResolvedValue({ data: [], error: null });
    const { default: NotebooksPage } = await import("@/app/(app)/notebooks/page");

    renderToStaticMarkup(await NotebooksPage());

    expect(workspacesEqMock).toHaveBeenCalledWith("user_id", "auth-user-9");
    expect(workspacesEqMock).not.toHaveBeenCalledWith("user_id", "current");
  });

  it("renders an error panel when workspace loading fails", async () => {
    workspacesOrderMock.mockResolvedValue({ data: null, error: { message: "workspace unavailable" } });
    const { default: NotebooksPage } = await import("@/app/(app)/notebooks/page");

    const markup = renderToStaticMarkup(await NotebooksPage());

    expect(markup).toContain("Could not load notebooks");
    expect(markup).toContain("Please refresh and try again.");
    expect(notebookListMock).not.toHaveBeenCalled();
  });

  it("renders an error panel when workspace-scoped notebook loading fails", async () => {
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    notebooksOrderMock.mockResolvedValue({ data: null, error: { message: "backend unavailable" } });
    const { default: NotebooksPage } = await import("@/app/(app)/notebooks/page");

    const markup = renderToStaticMarkup(await NotebooksPage());

    expect(markup).toContain("Could not load notebooks");
    expect(markup).toContain("Please refresh and try again.");
    expect(notebookListMock).not.toHaveBeenCalled();
  });

  it("does not query notebooks by a nonexistent notebook user_id column", async () => {
    workspacesOrderMock.mockResolvedValue({ data: [{ id: "workspace-1" }], error: null });
    notebooksOrderMock.mockResolvedValue({ data: [], error: null });
    const notebooksEqMock = vi.fn();
    notebooksSelectMock.mockReturnValue({ in: notebooksInMock, eq: notebooksEqMock });
    const { default: NotebooksPage } = await import("@/app/(app)/notebooks/page");

    const markup = renderToStaticMarkup(await NotebooksPage());

    expect(markup).toContain("Notebooks");
    expect(notebooksEqMock).not.toHaveBeenCalled();
  });
});
