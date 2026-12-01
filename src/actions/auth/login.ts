"use server";

import { universalApi } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { clearSession, readRefreshToken, saveSession } from "@/lib/api/cookies";
import { errors, invalid } from "@/lib/api/errors";
import { loginChallenge, staffSession } from "@/lib/api/schemas/auth";
import { currentPortal } from "@/lib/auth/current-portal";
import { codeError } from "@/lib/auth/messages";
import { isAuthCode, isEmail, isFilled, isToken } from "@/lib/utils/validation";
import type { LoginChallenge, LoginInput, StaffUser } from "@/types/auth";
import type { ActionResult } from "@/types/shared";

/**
 * Staff sign-in (flow F1): email and password (A1), then the code from the
 * authenticator app (A2). The portal comes from the address, never from the
 * form, so a company login can't be sent to the admin portal. The tokens stay
 * in HttpOnly cookies (src/lib/api/cookies.ts).
 */

/** A1. Answers the challenge for the authenticator code. */
export async function signIn(input: LoginInput): Promise<ActionResult<LoginChallenge>> {
  const fields: Record<string, string> = {};
  if (!isEmail(input?.email)) fields.email = isFilled(input?.email) ? "Enter an email address like name@example.com." : "Enter your email address.";
  if (!isFilled(input?.password)) fields.password = "Enter your password.";
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };

  const res = checked(
    await universalApi({
      endpoint: "/staff/auth/login",
      method: "POST",
      data: { portal: await currentPortal(), email: input.email.trim().toLowerCase(), password: input.password },
    }),
    loginChallenge,
    "POST /staff/auth/login",
  );
  if (res.ok) return { ok: true, data: res.data };

  const { code, retryAfterSeconds } = res.error;
  const message =
    code === "invalid_credentials"
      ? "The email or password is wrong. Check them and try again."
      : code === "too_many_attempts"
        ? tooManyAttempts(retryAfterSeconds)
        : code === "wrong_portal"
          ? "This account can't sign in here."
          : code === "account_suspended"
            ? "This account is suspended. Contact an admin."
            : res.error.message;
  return { ok: false, error: { ...res.error, message } };
}

/**
 * A2. Finishes sign-in, or the first sign-in after an invite, with the
 * authenticator code. Keeps the session and answers who signed in.
 */
export async function verifyCode(challengeToken: string, code: string): Promise<ActionResult<StaffUser>> {
  if (!isToken(challengeToken)) return { ok: false, error: { code: "challenge_expired", message: "That took too long. Sign in again.", status: 401 } };
  if (!isAuthCode(code)) return { ok: false, error: invalid({ code: "Enter the 6-digit code from your authenticator app." }) };
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };

  const res = checked(
    await universalApi({ endpoint: "/staff/auth/2fa", method: "POST", data: { challengeToken, code } }),
    staffSession,
    "POST /staff/auth/2fa",
  );
  if (!res.ok) return { ok: false, error: codeError(res.error) };

  await saveSession(res.data);
  return { ok: true, data: res.data.user };
}

/** A4. Ends the session here even if the API can't be reached: the person asked to leave. */
export async function signOut(): Promise<ActionResult<null>> {
  const refreshToken = await readRefreshToken();
  if (isApiConfigured() && refreshToken) {
    await universalApi<null>({ endpoint: "/staff/auth/logout", method: "POST", data: { refreshToken } });
  }
  await clearSession();
  return { ok: true, data: null };
}

function tooManyAttempts(seconds: number | undefined): string {
  if (!seconds) return "Too many attempts. Wait a few minutes, then try again.";
  const minutes = Math.ceil(seconds / 60);
  return `Too many attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}
