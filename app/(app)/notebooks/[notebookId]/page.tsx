/**
 * purpose: Fetch and render a notebook workspace with source management and grounded chat.
 * callers: Next.js app router for /notebooks/[notebookId].
 * deps: @/lib/db/server and @/components/notebooks/notebook-workspace.
 * API: Exports the NotebookDetailPage server component.
 * side effects: Reads caller-scoped notebook and source rows through the authenticated Supabase server client.
 */
import React from "react";
import { NotebookWorkspace } from "@/components/notebooks/notebook-workspace";
import { createSupabaseServerClient } from "@/lib/db/server";
import { getTranslations } from "@/lib/i18n/server";
import type { SourceStatus, SourceType } from "@/lib/types";

type PageProps = { params: Promise<{ notebookId: string }> };
type WorkspaceRow = { id: string };
type NotebookRow = {
  id: string;
  title: string;
  workspace_id: string;
  created_at: string;
  updated_at: string;
};
type SourceRow = {
  id: string;
  notebook_id: string;
  type: SourceType;
  title: string;
  storage_path: string | null;
  status: SourceStatus;
  created_at: string;
  updated_at: string;
};

type AuthUser = { id: string };

const toNotebook = ({ id, title, workspace_id, created_at, updated_at }: NotebookRow) => ({ id, title, workspaceId: workspace_id, createdAt: created_at, updatedAt: updated_at });
const toSource = ({ id, notebook_id, type, title, storage_path, status, created_at, updated_at }: SourceRow) => ({ id, notebookId: notebook_id, type, title, storagePath: storage_path, status, createdAt: created_at, updatedAt: updated_at });

const loadNotebook = async (supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, notebookId: string) => {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !(user as AuthUser | null)?.id) {
    return { notebook: null, sources: [], error: "Unauthorized" };
  }

  const { data: workspaces, error: workspacesError } = await supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", (user as AuthUser).id)
    .order("created_at", { ascending: true });

  if (workspacesError) {
    return { notebook: null, sources: [], error: workspacesError.message };
  }

  const workspaceIds = ((workspaces as WorkspaceRow[] | null) ?? []).map(({ id }) => id);

  if (!workspaceIds.length) {
    return { notebook: null, sources: [], error: "Notebook not found" };
  }

  const { data: notebook, error: notebookError } = await supabase
    .from("notebooks")
    .select("id,title,workspace_id,created_at,updated_at")
    .in("workspace_id", workspaceIds)
    .eq("id", notebookId)
    .single();

  if (notebookError || !(notebook as NotebookRow | null)?.id) {
    return { notebook: null, sources: [], error: "Notebook not found" };
  }

  const { data: sources, error: sourcesError } = await supabase
    .from("sources")
    .select("id,notebook_id,type,title,storage_path,status,created_at,updated_at")
    .eq("notebook_id", notebookId)
    .order("created_at", { ascending: false });

  if (sourcesError) {
    return { notebook: null, sources: [], error: sourcesError.message };
  }

  return {
    notebook: toNotebook(notebook as NotebookRow),
    sources: ((sources as SourceRow[] | null) ?? []).map(toSource),
    error: null
  };
};

export default async function NotebookDetailPage({ params }: PageProps) {
  const { notebookId } = await params;
  const supabase = await createSupabaseServerClient();
  const result = await loadNotebook(supabase, notebookId);
  const t = await getTranslations("notebookDetail");

  if (!result.notebook) {
    return (
      <div className="space-y-2 rounded-lg border border-slate-200 px-6 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">{t("missingTitle")}</h1>
        <p className="text-sm text-slate-600">{t("missingBody")}</p>
      </div>
    );
  }

  return <NotebookWorkspace initialSources={result.sources} notebook={result.notebook} />;
}
