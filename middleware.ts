/**
 * purpose: Protect notebook routes with Supabase session checks.
 * callers: Next.js middleware runtime.
 * deps: next/server, @supabase/ssr, @/lib/env.
 * API: middleware(request) and matcher config.
 * side effects: Refreshes Supabase auth cookies and redirects unauthenticated notebook requests.
 */
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env } from "@/lib/env";

type MiddlewareCookieOptions = Parameters<ReturnType<typeof NextResponse.next>["cookies"]["set"]>[2];
type MiddlewareCookieMutation = { name: string; value: string; options?: MiddlewareCookieOptions };
type MiddlewareResponse = ReturnType<typeof NextResponse.next>;

const createMiddlewareResponse = (request: import("next/server").NextRequest): MiddlewareResponse =>
  NextResponse.next({ request });

const applyResponseCookie = (response: MiddlewareResponse, { name, value, options }: MiddlewareCookieMutation) =>
  response.cookies.set(name, value, options);

const LOGIN_PATH = "/login";
const isProtectedPath = (pathname: string) => pathname === "/notebooks" || pathname.startsWith("/notebooks/");
const setRequestCookie = (
  request: import("next/server").NextRequest,
  { name, value, options }: MiddlewareCookieMutation
) => request.cookies.set(options ? { name, value, ...options } : { name, value });

export async function middleware(request: import("next/server").NextRequest) {
  let response = NextResponse.next();
  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet: MiddlewareCookieMutation[]) => {
        response = createMiddlewareResponse(request);

        for (const cookie of cookiesToSet) {
          setRequestCookie(request, cookie);
          applyResponseCookie(response, cookie);
        }
      }
    }
  });
  const {
    data: { user },
    error
  } = await supabase.auth.getUser();
  const { pathname, origin, search } = request.nextUrl;

  if ((error || !user) && isProtectedPath(pathname)) {
    const next = `${pathname}${search}`;
    return NextResponse.redirect(new URL(`${LOGIN_PATH}?next=${encodeURIComponent(next)}`, origin));
  }

  return response;
}

export const config = {
  matcher: ["/notebooks/:path*"]
};
