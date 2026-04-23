"use client";

/**
 * purpose: Provide locale and translation helpers to client components.
 * callers: Root layout and translated client components.
 * deps: react, @/lib/i18n/config, and @/lib/i18n/messages.
 * API: Exports LocaleProvider, useLocale, and useTranslations hooks.
 * side effects: None.
 */
import { createContext, useContext, useMemo } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { MessageCatalog, MessageNamespace } from "@/lib/i18n/messages";

type LocaleContextValue = {
  locale: Locale;
  messages: MessageCatalog;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  children,
  locale,
  messages
}: Readonly<LocaleContextValue & { children: React.ReactNode }>) {
  const value = useMemo(() => ({ locale, messages }), [locale, messages]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

const useLocaleContext = () => {
  const context = useContext(LocaleContext);

  if (!context) {
    throw new Error("Locale context is not available");
  }

  return context;
};

export const useLocale = () => useLocaleContext().locale;

export const useTranslations = <Namespace extends MessageNamespace>(namespace: Namespace) => {
  const { messages } = useLocaleContext();
  const scopedMessages = messages[namespace] as Record<string, string>;

  return (key: keyof MessageCatalog[Namespace], values?: Record<string, string | number>) => {
    const template = scopedMessages[String(key)];

    if (!values) {
      return template;
    }

    return Object.entries(values).reduce(
      (message, [name, value]) => message.replaceAll(`{${name}}`, String(value)),
      template
    );
  };
};
