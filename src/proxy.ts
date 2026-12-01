import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/api/config";
import { isPublicPath, signInPathFor } from "@/lib/auth/portal";
import { SESSION_COOKIES, refreshSession, sessionCookies } from "@/lib/api/tokens";

/**
 * Runs before every page and server action.
 *
 * 1. Keeps the session alive: the access token lasts 15 minutes and its cookie
 *    is gone once it expires. When only the refresh token is left, it is
 *    swapped for a new pair here, before the page renders, because server
 *    components can read cookies but not write them.
 * 2. Guards the console: no session at all, no console. This only looks at
 *    cookies; each screen still asks the API who is signed in (requireStaff).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const open = isPublicPath(pathname);
  const toSignIn = () => NextResponse.redirect(new URL(signInPathFor(pathname, search), request.url));

  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (access) return NextResponse.next();
  if (!refresh) return open ? NextResponse.next() : toSignIn();

  const result = await refreshSession(refresh);

  if (result.ok) {
    const writes = sessionCookies(result.session);
    // On the request, so this render already uses the new token; on the response, so the browser keeps it.
    for (const { name, value } of writes) request.cookies.set(name, value);
    const response = NextResponse.next({ request: { headers: request.headers } });
    for (const { name, value, options } of writes) response.cookies.set(name, value, options);
    return response;
  }

  if (!result.rejected) {
    // The API couldn't be reached: keep the refresh token for the next try.
    return open ? NextResponse.next() : toSignIn();
  }

  // The session is over (30 minutes idle, 12 hours in all, revoked, suspended): drop every session cookie.
  for (const name of SESSION_COOKIES) request.cookies.delete(name);
  const response = open ? NextResponse.next({ request: { headers: request.headers } }) : toSignIn();
  for (const name of SESSION_COOKIES) response.cookies.delete(name);
  return response;
}

export const config = {
  // Every page and server action, not static files or images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.\\w+$).*)"],
};
