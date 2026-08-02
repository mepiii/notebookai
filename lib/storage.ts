/**
 * purpose: Upload notebook source files into Supabase Storage with notebook-scoped paths.
 * callers: Notebook source API routes and future ingestion workflows.
 * deps: @supabase/supabase-js server client contract.
 * API: uploadSourceFile(supabase, { notebookId, file }) -> { path }.
 * side effects: Writes uploaded file bytes into the sources storage bucket.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

const SOURCE_BUCKET = "sources";

const sanitizeFileName = (value: string) => value.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "source";

const buildStoragePath = (notebookId: string, fileName: string) => `${notebookId}/${Date.now()}-${sanitizeFileName(fileName)}`;

export const uploadSourceFile = async (supabase: Pick<SupabaseClient, "storage">, { notebookId, file }: { notebookId: string; file: File }) => {
  const path = buildStoragePath(notebookId, file.name);
  const { error } = await supabase.storage.from(SOURCE_BUCKET).upload(path, file, {
    contentType: file.type || undefined,
    upsert: false
  });

  if (error) {
    throw new Error(error.message);
  }

  return { path };
};
