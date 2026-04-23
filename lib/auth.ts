/**
 * purpose: Provide minimal auth helpers for protected routes and server-side user access.
 * callers: App layouts, route handlers, and server actions.
 * deps: @/lib/db/server.
 * API: getCurrentUser() and requireUser().
 * side effects: Reads the current request auth state.
 */
import { createSupabaseServerClient } from "@/lib/db/server";

type AuthResult = Awaited<ReturnType<Awaited<ReturnType<typeof createSupabaseServerClient>>["auth"]["getUser"]>>;

export const getCurrentUser = async () => {
  const supabase = await createSupabaseServerClient();
  const result = await supabase.auth.getUser();

  return result.error ? null : result.data.user;
};

export const requireUser = (result: AuthResult) => {
  if (!result.data.user) {
    throw new Error("Unauthorized");
  }

  return result.data.user;
};
