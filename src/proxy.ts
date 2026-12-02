import { NextResponse, type NextRequest } from "next/server";
import { ACT_AS_IDLE_SECONDS } from "@/lib/api/acting";
import { ACCESS_COOKIE, ACT_AS_COOKIE, REFRESH_COOKIE } from "@/lib/api/config";
import { isPublicPath, portalFromHost, signInPathFor } from "@/lib/auth/portal";
import { isAdminOnlyPath, isCompanyOnlyPath } from "@/lib/navigation/console";
import { SESSION_COOKIES, cookieOptions, refreshSession, sessionCookies } from "@/lib/api/tokens";

/**
 * Runs before every page and server action.
 *
 * 1. Keeps the session alive: the access token lasts 15 minutes and its cookie
 *    is gone once it expires. When only the refresh token is left, it is
 *    swapped for a new pair here, before the page renders, because server
 *    components can read cookies but not write them.
 * 2. Guards the console: no session at all, no console. This only looks at
 *    cookies; each screen still asks the API who is signed in (requireStaff).
 * 0. Answers admin-only paths on the company portal with a 404, and
 *    company-only paths on the admin portal unless the admin acts as a company.
 * 3. Keeps "acting as a company" going while the admin is busy: it ends after
 *    30 minutes without a request (flow F10).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // The company portal never shows admin screens. Answer here with a real 404:
  // once the page streams, the status is stuck at 200 and the title gives the page away.
  const portal = portalFromHost(request.headers.get("x-forwarded-host") ?? request.headers.get("host"));
  const actingAsCompany = request.cookies.has(ACT_AS_COOKIE);
  if ((portal === "company" && isAdminOnlyPath(pathname)) || (portal === "admin" && !actingAsCompany && isCompanyOnlyPath(pathname))) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 });
  }

  const open = isPublicPath(pathname);
  const toSignIn = () => NextResponse.redirect(new URL(signInPathFor(pathname, search), request.url));

  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (access) return keepActing(request, NextResponse.next());
  if (!refresh) return open ? NextResponse.next() : toSignIn();

  const result = await refreshSession(refresh);

  if (result.ok) {
    const writes = sessionCookies(result.session);
    // On the request, so this render already uses the new token; on the response, so the browser keeps it.
    for (const { name, value } of writes) request.cookies.set(name, value);
    const response = NextResponse.next({ request: { headers: request.headers } });
    for (const { name, value, options } of writes) response.cookies.set(name, value, options);
    return keepActing(request, response);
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

/** A path no route answers, so a rewrite to it renders the not-found page. */
const NOT_FOUND_PATH = "/__not-found";

function keepActing(request: NextRequest, response: NextResponse): NextResponse {
  const acting = request.cookies.get(ACT_AS_COOKIE)?.value;
  if (acting) response.cookies.set(ACT_AS_COOKIE, acting, cookieOptions(ACT_AS_IDLE_SECONDS));
  return response;
}

export const config = {
  // Every page and server action, not static files or images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.\\w+$).*)"],
};
