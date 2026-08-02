"use client";

/**
 * purpose: Render a notebook workspace with source upload, source list, and grounded chat.
 * callers: app/(app)/notebooks/[notebookId]/page.
 * deps: react, @/components/sources/source-upload, and @/components/sources/source-list.
 * API: NotebookWorkspace({ notebook, initialSources }) displays notebook activity and posts chat questions.
 * side effects: Calls notebook sources and chat APIs, updates local source state, and stores the latest answer in memory.
 */
import React, { useState } from "react";
import { SourceList } from "@/components/sources/source-list";
import { SourceUpload } from "@/components/sources/source-upload";
import { useTranslations } from "@/lib/i18n/context";
import type { CitationRecord, SourceStatus, SourceType } from "@/lib/types";

type NotebookSummary = {
  id: string;
  title: string;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
};

type SourceSummary = {
  id: string;
  notebookId: string;
  type: SourceType;
  title: string;
  storagePath: string | null;
  status: SourceStatus;
  createdAt: string;
  updatedAt: string;
};

type ChatResult = {
  answer: string;
  citations: CitationRecord[];
};

type NotebookWorkspaceProps = {
  notebook: NotebookSummary;
  initialSources: SourceSummary[];
};

export function NotebookWorkspace({ notebook, initialSources }: NotebookWorkspaceProps) {
  const t = useTranslations("workspace");
  const [sources, setSources] = useState(initialSources);
  const [message, setMessage] = useState("");
  const [chatResult, setChatResult] = useState<ChatResult | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSourceCreated = (source: SourceSummary) => setSources((current) => [source, ...current]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChatError(null);

    const nextMessage = message.trim();

    if (!nextMessage) {
      setChatError(t("askQuestionError"));
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/notebooks/${notebook.id}/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: nextMessage })
      });
      const payload = (await response.json()) as { error?: string; answer?: string; citations?: CitationRecord[] };

      if (!response.ok || !payload.answer) {
        setChatError(payload.error ?? t("answerError"));
        return;
      }

      setChatResult({ answer: payload.answer, citations: payload.citations ?? [] });
      setMessage("");
    } catch {
      setChatError(t("answerError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">{t("eyebrow")}</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">{notebook.title}</h1>
        <p className="max-w-2xl text-sm text-slate-600">{t("subtitle")}</p>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-6">
          <SourceUpload notebookId={notebook.id} onCreated={handleSourceCreated} />
          <SourceList sources={sources} />
        </div>

        <section className="space-y-4 rounded-lg border border-slate-200 p-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">{t("chatTitle")}</h2>
            <p className="text-sm text-slate-600">{t("chatBody")}</p>
          </div>

          <form className="space-y-3" onSubmit={handleSubmit}>
            <textarea
              className="min-h-32 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              name="message"
              onChange={(event) => setMessage(event.target.value)}
              placeholder={t("chatPlaceholder")}
              value={message}
            />
            <button
              className="rounded-md bg-slate-950 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? t("asking") : t("ask")}
            </button>
            {chatError ? <p className="text-sm text-red-600">{chatError}</p> : null}
          </form>

          {chatResult ? (
            <div className="space-y-4 rounded-lg bg-slate-50 p-4">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">{t("answer")}</h3>
                <p className="whitespace-pre-wrap text-sm text-slate-800">{chatResult.answer}</p>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">{t("citations")}</h3>
                {chatResult.citations.length ? (
                  <ul className="space-y-2">
                    {chatResult.citations.map((citation) => (
                      <li className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700" key={citation.chunkId}>
                        <div className="font-medium text-slate-900">{t("chunk", { id: citation.chunkId })}</div>
                        <p className="mt-1 whitespace-pre-wrap">{citation.quote}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-600">{t("noCitations")}</p>
                )}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
