/**
 * purpose: Render public landing page with auth entry points.
 * callers: Next.js app router at the site root.
 * deps: next/link.
 * API: Exports HomePage server component.
 * side effects: None.
 */
import Link from "next/link";
import { getTranslations } from "@/lib/i18n/server";

export default async function HomePage() {
  const t = await getTranslations("landing");

  return (
    <main className="min-h-screen bg-white px-6 py-16 text-slate-950">
      <div className="mx-auto flex max-w-5xl flex-col gap-16">
        <section className="max-w-3xl space-y-6">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">{t("eyebrow")}</p>
          <h1 className="text-5xl font-semibold tracking-tight text-slate-950 sm:text-6xl">{t("title")}</h1>
          <p className="max-w-2xl text-lg leading-8 text-slate-600">{t("subtitle")}</p>
          <div className="flex flex-wrap gap-3">
            <Link className="rounded-md bg-slate-950 px-5 py-3 text-sm font-medium text-white" href="/signup">
              {t("startFree")}
            </Link>
            <Link className="rounded-md border border-slate-300 px-5 py-3 text-sm font-medium text-slate-950" href="/login">
              {t("logIn")}
            </Link>
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          <article className="rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold">{t("featureOneTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{t("featureOneBody")}</p>
          </article>
          <article className="rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold">{t("featureTwoTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{t("featureTwoBody")}</p>
          </article>
          <article className="rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold">{t("featureThreeTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{t("featureThreeBody")}</p>
          </article>
        </section>
      </div>
    </main>
  );
}
