/**
 * purpose: Define supported locales and cookie settings for NotebookAI UI translations.
 * callers: Root layout, language switcher, and translation helpers.
 * deps: None.
 * API: Exports locale constants, labels, and locale helpers.
 * side effects: None.
 */
export const LOCALE_COOKIE_NAME = "notebookai-locale";

export const SUPPORTED_LOCALES = ["en-US", "en-GB", "id", "ko", "ja"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en-US";

export const LOCALE_LABELS: Record<Locale, string> = {
  "en-US": "English (US)",
  "en-GB": "English (UK)",
  id: "Indonesia",
  ko: "Korean",
  ja: "Japanese"
};

export const isLocale = (value: string | undefined | null): value is Locale =>
  !!value && SUPPORTED_LOCALES.includes(value as Locale);

export const resolveLocale = (value: string | undefined | null): Locale =>
  (isLocale(value) ? value : DEFAULT_LOCALE);
