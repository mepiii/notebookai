"use client";

/**
 * purpose: Render a notebook source status list with minimal metadata.
 * callers: Future notebook detail page and source management views.
 * deps: @/lib/types.
 * API: SourceList({ sources }) displays source titles, types, and current processing states.
 * side effects: None.
 */
import { useTranslations } from "@/lib/i18n/context";
import type { SourceStatus, SourceType } from "@/lib/types";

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

type SourceListProps = {
  sources: SourceSummary[];
};

export function SourceList({ sources }: SourceListProps) {
  const t = useTranslations("sources");
  const statusLabels: Record<SourceStatus, string> = {
    queued: t("statusQueued"),
    processing: t("statusProcessing"),
    indexed: t("statusIndexed"),
    failed: t("statusFailed")
  };

  if (!sources.length) {
    return <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-sm text-slate-600">{t("empty")}</div>;
  }

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{t("listTitle")}</h2>
        <p className="text-sm text-slate-600">{t("listBody")}</p>
      </div>
      <ul className="space-y-3">
        {sources.map((source) => (
          <li className="rounded-lg border border-slate-200 px-4 py-3" key={source.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-medium text-slate-950">{source.title}</div>
                <div className="text-sm text-slate-600">{source.type.toUpperCase()}</div>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{statusLabels[source.status]}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
