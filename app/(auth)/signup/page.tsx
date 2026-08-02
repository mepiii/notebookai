/**
 * purpose: Render signup page for NotebookAI account creation.
 * callers: Next.js app router for /signup.
 * deps: react and @/components/auth/auth-form.
 * API: Exports SignupPage server component.
 * side effects: None.
 */
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { getTranslations } from "@/lib/i18n/server";

export default async function SignupPage() {
  const t = await getTranslations("common");

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-16 text-slate-950">
      <Suspense fallback={<div className="text-sm text-slate-600">{t("loading")}</div>}>
        <AuthForm mode="signup" />
      </Suspense>
    </main>
  );
}
