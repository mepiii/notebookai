/**
 * purpose: List and create authenticated user notebooks through Supabase-backed route handlers.
 * callers: Notebook list page and future notebook creation UI.
 * deps: next/server and @/lib/db/server.
 * API: GET() returns notebook summaries; POST(request) creates a notebook in the caller's workspace.
 * side effects: Reads auth state, selects only caller-owned rows, lazily creates a personal workspace, and inserts notebook rows.
 */
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/db/server";

type NotebookRow = {
  id: string;
  title: string;
  workspace_id: string;
  created_at: string;
  updated_at: string;
};

type WorkspaceRow = { id: string };
type WorkspaceLookupRow = WorkspaceRow & { created_at?: string };
type QueryError = { code?: string; message?: string };

const UNAUTHORIZED_ERROR = "Unauthorized";
const GENERIC_ERROR = "Something went wrong";
const PERSONAL_WORKSPACE_NAME = "Personal";
const DUPLICATE_KEY_ERROR = "23505";

const toNotebook = ({ id, title, workspace_id, created_at, updated_at }: NotebookRow) => ({ id, title, workspaceId: workspace_id, createdAt: created_at, updatedAt: updated_at });

const getUserId = async () => {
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

const listOwnedWorkspaces = async (
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  limit?: number
) => {
  const query = supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  const { data, error } = await (typeof limit === "number" ? query.limit(limit) : query);

  if (error) {
    throw new Error(error.message);
  }

  return (data as WorkspaceLookupRow[] | null) ?? [];
};

const getOrCreateWorkspaceId = async (supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, userId: string) => {
  const existingWorkspaceId = (await listOwnedWorkspaces(supabase, userId, 1))[0]?.id;

  if (existingWorkspaceId) {
    return existingWorkspaceId;
  }

  const { data: createdWorkspace, error: createdWorkspaceError } = await supabase
    .from("workspaces")
    .insert({ name: PERSONAL_WORKSPACE_NAME, user_id: userId })
    .select("id")
    .single();

  if ((createdWorkspace as WorkspaceRow | null)?.id) {
    return (createdWorkspace as WorkspaceRow).id;
  }

  if ((createdWorkspaceError as QueryError | null)?.code === DUPLICATE_KEY_ERROR) {
    const retriedWorkspaceId = (await listOwnedWorkspaces(supabase, userId, 1))[0]?.id;

    if (retriedWorkspaceId) {
      return retriedWorkspaceId;
    }
  }

  throw new Error((createdWorkspaceError as QueryError | null)?.message ?? "Workspace creation failed");
};

const readTitle = async (request: Request) => {
  const body = (await request.json().catch(() => null)) as { title?: unknown } | null;
  const title = typeof body?.title === "string" ? body.title.trim() : "";

  if (!title) {
    return { error: NextResponse.json({ error: "Title is required" }, { status: 400 }) };
  }

  return { title };
};

export const GET = async () => {
  const auth = await getUserId();

  if ("error" in auth) {
    return auth.error;
  }

  try {
    const workspaceIds = (await listOwnedWorkspaces(auth.supabase, auth.userId)).map(({ id }) => id);

    if (!workspaceIds.length) {
      return NextResponse.json({ notebooks: [] });
    }

    const { data, error } = await auth.supabase
      .from("notebooks")
      .select("id,title,workspace_id,created_at,updated_at")
      .in("workspace_id", workspaceIds)
      .order("updated_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
    }

    return NextResponse.json({ notebooks: ((data as NotebookRow[] | null) ?? []).map(toNotebook) });
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
};

export const POST = async (request: Request) => {
  const auth = await getUserId();

  if ("error" in auth) {
    return auth.error;
  }

  const payload = await readTitle(request);

  if ("error" in payload) {
    return payload.error;
  }

  try {
    const workspaceId = await getOrCreateWorkspaceId(auth.supabase, auth.userId);
    const { data, error } = await auth.supabase
      .from("notebooks")
      .insert({ title: payload.title, workspace_id: workspaceId })
      .select("id,title,workspace_id,created_at,updated_at")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
    }

    return NextResponse.json({ notebook: toNotebook(data as NotebookRow) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
};
