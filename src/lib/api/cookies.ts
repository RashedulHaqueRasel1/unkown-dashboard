import { cookies } from "next/headers";
import { ACT_AS_IDLE_SECONDS, parseActingAs, serializeActingAs } from "@/lib/api/acting";
import { ACCESS_COOKIE, ACT_AS_COOKIE, REFRESH_COOKIE, STEP_UP_COOKIE, WALLET_COOKIE } from "@/lib/api/config";
import { SESSION_COOKIES, cookieOptions, secondsUntil, sessionCookies } from "@/lib/api/tokens";
import type { StaffSession } from "@/types/auth";
import type { ActingAs } from "@/types/companies";

/**
 * The console talks to the API from the server (server actions and server
 * components), so the API's tokens never reach the browser's scripts. They
 * live in HttpOnly cookies on the console's own subdomain; universalApi turns
 * the access token into an `Authorization: Bearer` header, and the proxy swaps
 * an expired access token for a new one (src/proxy.ts).
 *
 * Reading works anywhere on the server; writing only inside server actions
 * and route handlers.
 */

/** The access token, or null when nobody is signed in (or it has just expired; the proxy renews it). */
export async function readSession(): Promise<string | null> {
  return (await cookies()).get(ACCESS_COOKIE)?.value ?? null;
}

export async function readRefreshToken(): Promise<string | null> {
  return (await cookies()).get(REFRESH_COOKIE)?.value ?? null;
}

/** Keeps a new session after the authenticator code (A2). */
export async function saveSession(session: StaffSession) {
  const jar = await cookies();
  for (const { name, value, options } of sessionCookies(session)) jar.set(name, value, options);
}

export async function clearSession() {
  const jar = await cookies();
  for (const name of SESSION_COOKIES) jar.delete(name);
}

/** Keeps the step-up token (A6) until it expires. */
export async function saveStepUpToken(token: string, expiresAt: string) {
  (await cookies()).set(STEP_UP_COOKIE, token, cookieOptions(secondsUntil(expiresAt, Date.now(), 1)));
}

/** The step-up token for an action that needs one (rule S5), or undefined when there is none. */
export async function readStepUpToken(): Promise<string | undefined> {
  return (await cookies()).get(STEP_UP_COOKIE)?.value;
}

/** Keeps the Wallet page unlocked for its 10 minutes. */
export async function saveWalletToken(token: string, expiresAt: string) {
  (await cookies()).set(WALLET_COOKIE, token, cookieOptions(secondsUntil(expiresAt, Date.now(), 1)));
}

/** The Wallet page's unlock token, or undefined when the page is locked. */
export async function readWalletToken(): Promise<string | undefined> {
  return (await cookies()).get(WALLET_COOKIE)?.value;
}

export async function clearWalletToken() {
  (await cookies()).delete(WALLET_COOKIE);
}

/** Starts acting as a company (flow F10). */
export async function saveActingAs(acting: ActingAs) {
  (await cookies()).set(ACT_AS_COOKIE, serializeActingAs(acting), cookieOptions(ACT_AS_IDLE_SECONDS));
}

/** The company the admin is acting as, or null. Only meaningful for admins: see getActingAs. */
export async function readActingAs(): Promise<ActingAs | null> {
  return parseActingAs((await cookies()).get(ACT_AS_COOKIE)?.value);
}

export async function clearActingAs() {
  (await cookies()).delete(ACT_AS_COOKIE);
}
