/**
 * purpose: List and create caller-owned notebook sources through authenticated Supabase route handlers.
 * callers: Notebook detail source UI and ingestion workflows.
 * deps: next/server, @/lib/db/server, and @/lib/storage.
 * API: GET() returns notebook sources; POST(request) uploads a file and creates a queued source row.
 * side effects: Reads auth state, verifies workspace-owned notebook lineage, uploads files to storage, and inserts source rows.
 */
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/db/server";
import { uploadSourceFile } from "@/lib/storage";
import type { SourceStatus, SourceType } from "@/lib/types";

type WorkspaceRow = { id: string };
type NotebookRow = { id: string };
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

type RouteContext = { params: Promise<{ notebookId: string }> };

const UNAUTHORIZED_ERROR = "Unauthorized";
const GENERIC_ERROR = "Something went wrong";
const NOTEBOOK_NOT_FOUND_ERROR = "Notebook not found";
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_TEXT_TYPES = new Set(["text/plain", "text/markdown", "application/json", "text/csv", "application/pdf", ""]);

const toSource = ({ id, notebook_id, type, title, storage_path, status, created_at, updated_at }: SourceRow) => ({
  id,
  notebookId: notebook_id,
  type,
  title,
  storagePath: storage_path,
  status,
  createdAt: created_at,
  updatedAt: updated_at
});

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

const readFile = async (request: Request) => {
  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File) || !file.name.trim()) {
    return { error: NextResponse.json({ error: "File is required" }, { status: 400 }) };
  }

  if (file.size <= 0) {
    return { error: NextResponse.json({ error: "File is empty" }, { status: 400 }) };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return { error: NextResponse.json({ error: "File is too large" }, { status: 400 }) };
  }

  const fileName = file.name.toLowerCase();

  if (!ALLOWED_TEXT_TYPES.has(file.type) || (!fileName.endsWith(".pdf") && !fileName.endsWith(".txt") && !fileName.endsWith(".md") && !fileName.endsWith(".csv") && !fileName.endsWith(".json"))) {
    return { error: NextResponse.json({ error: "Unsupported file type" }, { status: 400 }) };
  }

  return { file };
};

const getSourceType = (file: File): SourceType => (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "text");

export const GET = async (_request: Request, context: RouteContext) => {
  const auth = await getAuth();

  if ("error" in auth) {
    return auth.error;
  }

  const { notebookId } = await context.params;

  try {
    const ownership = await assertOwnedNotebook(auth.supabase, auth.userId, notebookId);

    if ("error" in ownership) {
      return ownership.error;
    }

    const { data, error } = await auth.supabase
      .from("sources")
      .select("id,notebook_id,type,title,storage_path,status,created_at,updated_at")
      .eq("notebook_id", notebookId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
    }

    return NextResponse.json({ sources: ((data as SourceRow[] | null) ?? []).map(toSource) });
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
};

export const POST = async (request: Request, context: RouteContext) => {
  const auth = await getAuth();

  if ("error" in auth) {
    return auth.error;
  }

  const { notebookId } = await context.params;

  try {
    const ownership = await assertOwnedNotebook(auth.supabase, auth.userId, notebookId);

    if ("error" in ownership) {
      return ownership.error;
    }

    const payload = await readFile(request);

    if ("error" in payload) {
      return payload.error;
    }

    const { path } = await uploadSourceFile(auth.supabase, { file: payload.file, notebookId });
    const { data, error } = await auth.supabase
      .from("sources")
      .insert({
        notebook_id: notebookId,
        status: "queued",
        storage_path: path,
        title: payload.file.name,
        type: getSourceType(payload.file)
      })
      .select("id,notebook_id,type,title,storage_path,status,created_at,updated_at")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
    }

    return NextResponse.json({ source: toSource(data as SourceRow) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
};
