/*
Purpose: Guard authenticated app routes and provide a minimal shell for notebook pages.
Callers: Next.js app router for routes inside app/(app).
Deps: next/link, next/navigation, and @/lib/auth.
API: Exports the authenticated AppLayout server component.
Side effects: Redirects unauthenticated users to /login with the requested path.
*/
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getTranslations } from "@/lib/i18n/server";

export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const common = await getTranslations("common");

  if (!user) {
    redirect("/login?next=%2Fnotebooks");
  }

  return (
    <div className="min-h-screen bg-white text-slate-950">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link className="text-lg font-semibold" href="/notebooks">
            {common("brand")}
          </Link>
          <p className="text-sm text-slate-600">{user.email ?? common("signedInFallback")}</p>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-10">{children}</main>
    </div>
  );
}
