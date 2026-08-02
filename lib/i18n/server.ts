/**
 * purpose: Resolve locale cookie and translation access for server components.
 * callers: Root layout and translated server routes.
 * deps: next/headers, @/lib/i18n/config, and @/lib/i18n/messages.
 * API: Exports server helpers for locale lookup and translation access.
 * side effects: Reads request cookies.
 */
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME, type Locale, resolveLocale } from "@/lib/i18n/config";
import { messages, type MessageCatalog, type MessageNamespace } from "@/lib/i18n/messages";

export const getLocale = async (): Promise<Locale> => {
  try {
    const cookieStore = await cookies();
    return resolveLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value ?? DEFAULT_LOCALE);
  } catch {
    return DEFAULT_LOCALE;
  }
};

export const getMessages = async (): Promise<MessageCatalog> => messages[await getLocale()];

export const getTranslations = async <Namespace extends MessageNamespace>(namespace: Namespace) => {
  const catalog = await getMessages();
  const scopedMessages = catalog[namespace] as Record<string, string>;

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
