/**
 * purpose: Create the request-scoped Supabase server client backed by Next cookie storage.
 * callers: Server components, route handlers, and auth helpers.
 * deps: next/headers, @supabase/ssr, @/lib/env.
 * API: createSupabaseServerClient().
 * side effects: Reads request cookies and writes refreshed auth cookies when allowed.
 */
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { env } from "@/lib/env";

type CookieOptions = Parameters<Awaited<ReturnType<typeof cookies>>["set"]>[2];
type CookieMutation = { name: string; value: string; options?: CookieOptions };

export const createSupabaseServerClient = async () => {
  const cookieStore = await cookies();

  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet: CookieMutation[]) => {
        for (const { name, value, options } of cookiesToSet) {
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Server components may be read-only.
          }
        }
      }
    }
  });
};
