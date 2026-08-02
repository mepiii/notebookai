/**
 * purpose: Create the browser Supabase client for authenticated client-side reads and mutations.
 * callers: Client components and browser-side auth flows.
 * deps: @supabase/ssr, @/lib/env.
 * API: createSupabaseBrowserClient().
 * side effects: Lazily memoizes one browser client per bundle instance.
 */
import { createBrowserClient } from "@supabase/ssr";
import { browserEnv } from "@/lib/env-browser";

let browserClient: ReturnType<typeof createBrowserClient> | undefined;

export const createSupabaseBrowserClient = () =>
  (browserClient ??= createBrowserClient(browserEnv.NEXT_PUBLIC_SUPABASE_URL, browserEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY));
