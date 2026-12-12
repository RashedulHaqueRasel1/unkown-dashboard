import { ACCESS_COOKIE, ACT_AS_COOKIE, REFRESH_COOKIE, STEP_UP_COOKIE, apiBaseUrl, WALLET_COOKIE } from "@/lib/api/config";
import { formatFailure } from "@/lib/api/decode";
import { staffSession } from "@/lib/api/schemas/auth";
import type { StaffSession } from "@/types/auth";

/**
 * Session cookies and token refresh, without next/headers, so both the proxy
 * (which sees the request and response objects) and server actions (which use
 * cookies()) can share them.
 */

export type CookieWrite = {
  name: string;
  value: string;
  options: {
    httpOnly: true;
    secure: boolean;
    sameSite: "strict";
    path: "/";
    maxAge: number;
  };
};

/** A staff session lasts 12 hours at most (01-auth-roles-audit.md); the API decides sooner. */
export const SESSION_MAX_SECONDS = 12 * 60 * 60;

/** Drop the access cookie a little before the token expires, so a request never carries a token that dies mid-flight. */
const EXPIRY_MARGIN_SECONDS = 30;

/** HttpOnly, Secure in production, SameSite=Strict (plan, section 8). Cookies are per subdomain, so the two portals never share them. */
export const cookieOptions = (maxAge: number): CookieWrite["options"] => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
  maxAge,
});

/** Seconds from `now` until `iso`, never below `floor`. */
export function secondsUntil(iso: string, now: number, floor = 60): number {
  return Math.max(floor, Math.floor((Date.parse(iso) - now) / 1000));
}

/** The cookies that hold a session. */
export function sessionCookies(session: Pick<StaffSession, "accessToken" | "refreshToken" | "accessExpiresAt">, now = Date.now()): CookieWrite[] {
  return [
    { name: ACCESS_COOKIE, value: session.accessToken, options: cookieOptions(Math.max(60, secondsUntil(session.accessExpiresAt, now, 0) - EXPIRY_MARGIN_SECONDS)) },
    { name: REFRESH_COOKIE, value: session.refreshToken, options: cookieOptions(SESSION_MAX_SECONDS) },
  ];
}

/** Every cookie that makes up a session, for signing out. */
export const SESSION_COOKIES = [ACCESS_COOKIE, REFRESH_COOKIE, STEP_UP_COOKIE, ACT_AS_COOKIE, WALLET_COOKIE] as const;

export type RefreshResult =
  | { ok: true; session: StaffSession }
  /** rejected: the API said no (expired, revoked or reused), so the session is over. Otherwise it was a network or server hiccup. */
  | { ok: false; rejected: boolean };

/*
 * A refresh token works once: the API swaps it for a new pair and treats a
 * second use as theft, ending every session of that user. A page load can fire
 * several requests at once (the page plus link prefetches), each with the same
 * expired access cookie, so concurrent refreshes of one token share one API
 * call, and its answer is reused for a short while afterwards.
 */
const REUSE_MS = 30_000;
const recent = new Map<string, { at: number; result: Promise<RefreshResult> }>();

/** A3. `POST /staff/auth/refresh`. */
export function refreshSession(refreshToken: string): Promise<RefreshResult> {
  const now = Date.now();
  for (const [token, entry] of recent) if (now - entry.at > REUSE_MS) recent.delete(token);

  const existing = recent.get(refreshToken);
  if (existing) return existing.result;

  const result = callRefresh(refreshToken);
  recent.set(refreshToken, { at: now, result });
  // A hiccup (network, 5xx) isn't remembered: the next request may try again.
  void result.then((r) => {
    if (!r.ok && !r.rejected) recent.delete(refreshToken);
  });
  return result;
}

async function callRefresh(refreshToken: string): Promise<RefreshResult> {
  const url = apiBaseUrl();
  if (!url) return { ok: false, rejected: false };

  let res: Response;
  try {
    res = await fetch(`${url}/staff/auth/refresh`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { ok: false, rejected: false };
  }

  // 400 (malformed), 401 (expired, revoked, reused, 30 minutes idle) and 403 (suspended) all end this session.
  if (res.status === 400 || res.status === 401 || res.status === 403) return { ok: false, rejected: true };
  if (!res.ok) return { ok: false, rejected: false };

  const decoded = staffSession(await res.json().catch(() => undefined));
  if (!decoded.ok) {
    console.error(`[api contract] POST /staff/auth/refresh ${formatFailure(decoded)}`);
    return { ok: false, rejected: false };
  }
  return { ok: true, session: decoded.value };
}

/** Test-only: forget the shared refresh answers. */
export function __resetRefreshCache() {
  recent.clear();
}
