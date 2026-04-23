/**
 * purpose: Fetch and render the authenticated user's notebook index page.
 * callers: Next.js app router for /notebooks.
 * deps: @/lib/db/server and @/components/notebooks/notebook-list.
 * API: Exports the NotebooksPage server component.
 * side effects: Reads caller-scoped notebook rows through the authenticated Supabase server client.
 */
import React from "react";
import { NotebookList } from "@/components/notebooks/notebook-list";
import { createSupabaseServerClient } from "@/lib/db/server";
import { getTranslations } from "@/lib/i18n/server";

type NotebookRow = {
  id: string;
  title: string;
  workspace_id: string;
  created_at: string;
  updated_at: string;
};

type WorkspaceRow = { id: string };
type AuthUser = { id: string };

const toNotebook = ({ id, title, workspace_id, created_at, updated_at }: NotebookRow) => ({ id, title, workspaceId: workspace_id, createdAt: created_at, updatedAt: updated_at });

const loadNotebooks = async (supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) => {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !(user as AuthUser | null)?.id) {
    return { data: [] as NotebookRow[], error: authError ?? { message: "Unauthorized" } };
  }

  const { data: workspaces, error: workspacesError } = await supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", (user as AuthUser).id)
    .order("created_at", { ascending: true });

  if (workspacesError) {
    return { data: [] as NotebookRow[], error: workspacesError };
  }

  const workspaceIds = ((workspaces as WorkspaceRow[] | null) ?? []).map(({ id }) => id);

  if (!workspaceIds.length) {
    return { data: [] as NotebookRow[], error: null };
  }

  const { data, error } = await supabase
    .from("notebooks")
    .select("id,title,workspace_id,created_at,updated_at")
    .in("workspace_id", workspaceIds)
    .order("updated_at", { ascending: false });

  return { data: (data as NotebookRow[] | null) ?? [], error };
};

export default async function NotebooksPage() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await loadNotebooks(supabase);
  const t = await getTranslations("notebooksPage");

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-slate-600">{t("subtitle")}</p>
      </div>
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">{t("loadErrorTitle")}</p>
          <p>{t("loadErrorBody")}</p>
        </div>
      ) : (
        <NotebookList initialNotebooks={((data as NotebookRow[] | null) ?? []).map(toNotebook)} />
      )}
    </div>
  );
}
