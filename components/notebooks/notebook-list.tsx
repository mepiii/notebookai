"use client";

/**
 * purpose: Render a minimal notebook list with inline creation for the authenticated app shell.
 * callers: app/(app)/notebooks/page.
 * deps: react and next/link.
 * API: NotebookList({ initialNotebooks }) displays notebooks and posts new notebook titles.
 * side effects: Calls /api/notebooks and navigates to the created notebook page on success.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "@/lib/i18n/context";

type NotebookSummary = {
  id: string;
  title: string;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
};

type NotebookListProps = {
  initialNotebooks: NotebookSummary[];
};

const formatUpdatedAt = (value: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export function NotebookList({ initialNotebooks }: NotebookListProps) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("notebookList");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notebooks, setNotebooks] = useState(initialNotebooks);
  const hasNotebooks = useMemo(() => notebooks.length > 0, [notebooks.length]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/notebooks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title })
      });
      const payload = (await response.json()) as { error?: string; notebook?: NotebookSummary };

      if (!response.ok || !payload.notebook) {
        setError(payload.error ?? t("createError"));
        return;
      }

      setNotebooks((current) => [payload.notebook!, ...current]);
      setTitle("");
      router.push(`/notebooks/${payload.notebook.id}`);
      router.refresh();
    } catch {
      setError(t("createError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="space-y-8">
      <form className="space-y-3 rounded-lg border border-slate-200 p-4" onSubmit={handleSubmit}>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{t("createTitle")}</h2>
          <p className="text-sm text-slate-600">{t("createBody")}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2"
            name="title"
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t("titlePlaceholder")}
            value={title}
          />
          <button
            className="rounded-md bg-slate-950 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? t("creating") : t("create")}
          </button>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>

      <div className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold">{t("yourNotebooks")}</h2>
          <p className="text-sm text-slate-600">{t("recentFirst")}</p>
        </div>
        {hasNotebooks ? (
          <ul className="space-y-3">
            {notebooks.map((notebook) => (
              <li key={notebook.id}>
                <Link
                  className="block rounded-lg border border-slate-200 px-4 py-3 transition hover:border-slate-300 hover:bg-slate-50"
                  href={`/notebooks/${notebook.id}`}
                >
                  <div className="font-medium text-slate-950">{notebook.title}</div>
                  <div className="text-sm text-slate-600">{t("updated", { value: formatUpdatedAt(notebook.updatedAt, locale) })}</div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-sm text-slate-600">
            {t("empty")}
          </div>
        )}
      </div>
    </section>
  );
}
