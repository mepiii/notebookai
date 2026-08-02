/*
Purpose: Provide root HTML shell and locale context for app router.
Callers: Next.js app router for every route.
Deps: locale server/context helpers and language switcher.
API: Exports async RootLayout component.
Side effects: Reads locale cookie and sets document language.
*/
import { LanguageSwitcher } from "@/components/language-switcher";
import { LocaleProvider } from "@/lib/i18n/context";
import { getLocale, getMessages } from "@/lib/i18n/server";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body className="bg-slate-50 text-slate-950">
        <LocaleProvider locale={locale} messages={messages}>
          <div className="fixed right-4 top-4 z-50">
            <LanguageSwitcher />
          </div>
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
