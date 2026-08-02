"use client";

/**
 * purpose: Let users switch NotebookAI UI language without leaving current page.
 * callers: Root layout.
 * deps: next/navigation and locale helpers.
 * API: Exports LanguageSwitcher client component.
 * side effects: Persists locale cookie and refreshes current route.
 */
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE_NAME, LOCALE_LABELS, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n/config";
import { useLocale, useTranslations } from "@/lib/i18n/context";

export function LanguageSwitcher() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("common");

  const handleChange = (nextLocale: Locale) => {
    document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };

  return (
    <label className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-sm text-slate-700 shadow-sm backdrop-blur">
      <span className="font-medium text-slate-900">{t("languageLabel")}</span>
      <select
        aria-label={t("languageLabel")}
        className="bg-transparent text-sm text-slate-700 outline-none"
        onChange={(event) => handleChange(event.target.value as Locale)}
        value={locale}
      >
        {SUPPORTED_LOCALES.map((supportedLocale) => (
          <option key={supportedLocale} value={supportedLocale}>
            {LOCALE_LABELS[supportedLocale]}
          </option>
        ))}
      </select>
    </label>
  );
}
