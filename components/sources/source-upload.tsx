"use client";

/**
 * purpose: Render a minimal source upload form for notebook detail pages.
 * callers: Future notebook source page and source management layouts.
 * deps: react.
 * API: SourceUpload({ notebookId, onCreated }) uploads a file to the notebook sources route.
 * side effects: Posts multipart uploads to the notebook sources API and updates local UI state.
 */
import { useState } from "react";
import { useTranslations } from "@/lib/i18n/context";

type SourceSummary = {
  id: string;
  notebookId: string;
  type: "pdf" | "text" | "url";
  title: string;
  storagePath: string | null;
  status: "queued" | "processing" | "indexed" | "failed";
  createdAt: string;
  updatedAt: string;
};

type SourceUploadProps = {
  notebookId: string;
  onCreated?: (source: SourceSummary) => void;
};

export function SourceUpload({ notebookId, onCreated }: SourceUploadProps) {
  const t = useTranslations("sources");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!file) {
      setError(t("chooseFileError"));
      return;
    }

    setError(null);
    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`/api/notebooks/${notebookId}/sources`, { method: "POST", body: formData });
      const payload = (await response.json()) as { error?: string; source?: SourceSummary };

      if (!response.ok || !payload.source) {
        setError(payload.error ?? t("uploadError"));
        return;
      }

      setFile(null);
      onCreated?.(payload.source);
      const input = event.currentTarget.elements.namedItem("file");

      if (input instanceof HTMLInputElement) {
        input.value = "";
      }
    } catch {
      setError(t("uploadError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="space-y-3 rounded-lg border border-slate-200 p-4" onSubmit={handleSubmit}>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("uploadTitle")}</h2>
        <p className="text-sm text-slate-600">{t("uploadBody")}</p>
      </div>
      <input
        accept=".pdf,.txt,.md,text/plain,application/pdf"
        className="block w-full text-sm text-slate-700"
        name="file"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        type="file"
      />
      <button
        className="rounded-md bg-slate-950 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? t("uploading") : t("upload")}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}
