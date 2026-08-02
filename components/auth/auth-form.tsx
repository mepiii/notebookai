"use client";

/**
 * purpose: Render shared auth form UI for login and signup flows.
 * callers: app/(auth)/login/page and app/(auth)/signup/page.
 * deps: react, next/link, next/navigation, and @/lib/db/browser.
 * API: AuthForm({ mode }) renders email/password auth flow.
 * side effects: Calls Supabase auth endpoints and navigates on success.
 */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/db/browser";
import { useTranslations } from "@/lib/i18n/context";

type AuthMode = "login" | "signup";

type AuthFormProps = {
  mode: AuthMode;
};

const getSafeNextPath = (nextPath: string | null): "/notebooks" | "/login" | "/signup" => {
  if (nextPath === "/login" || nextPath === "/signup") {
    return nextPath;
  }

  return "/notebooks";
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nextPath = getSafeNextPath(searchParams.get("next"));
  const copy =
    mode === "login"
      ? {
          title: t("loginTitle"),
          subtitle: t("loginSubtitle"),
          submit: t("loginSubmit"),
          switchHref: "/signup" as const,
          switchLabel: t("createAccount")
        }
      : {
          title: t("signupTitle"),
          subtitle: t("signupSubtitle"),
          submit: t("signupSubmit"),
          switchHref: "/login" as const,
          switchLabel: t("alreadyHaveAccount")
        };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError(t("requiredError"));
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        router.replace(nextPath);
        router.refresh();
        return;
      }

      const { error: signUpError, data } = await supabase.auth.signUp({ email: trimmedEmail, password });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.replace(nextPath);
        router.refresh();
        return;
      }

      setNotice(t("confirmNotice"));
    } catch {
      setError(t("requestError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">{common("brand")}</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">{copy.title}</h1>
        <p className="text-sm text-slate-600">{copy.subtitle}</p>
      </div>

      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        <label className="block space-y-2 text-sm font-medium text-slate-700">
          <span>{t("email")}</span>
          <input
            autoComplete="email"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-950"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t("emailPlaceholder")}
            type="email"
            value={email}
          />
        </label>

        <label className="block space-y-2 text-sm font-medium text-slate-700">
          <span>{t("password")}</span>
          <input
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-950"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t("passwordPlaceholder")}
            type="password"
            value={password}
          />
        </label>

        <button
          className="w-full rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? t("working") : copy.submit}
        </button>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {notice ? <p className="text-sm text-emerald-700">{notice}</p> : null}
      </form>

      <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-200 pt-4 text-sm text-slate-600">
        <Link className="font-medium text-slate-950 underline-offset-4 hover:underline" href={copy.switchHref}>
          {copy.switchLabel}
        </Link>
        <Link className="underline-offset-4 hover:underline" href="/">
          {t("backHome")}
        </Link>
      </div>
    </section>
  );
}
