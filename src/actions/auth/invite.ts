"use server";

import { universalApi } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { errors, invalid } from "@/lib/api/errors";
import { authenticatorSetup } from "@/lib/api/schemas/auth";
import { PASSWORD_MIN_LENGTH, isLongEnoughPassword, isToken } from "@/lib/utils/validation";
import type { AuthenticatorSetup } from "@/types/auth";
import type { ActionResult } from "@/types/shared";

/**
 * A8. Accepting an invite (flow F3): the person sets a password, then adds the
 * authenticator the answer describes. Their first code goes to verifyCode (A2),
 * which signs them in; the account is active only after that code.
 */
export async function acceptInvite(token: string, password: string): Promise<ActionResult<AuthenticatorSetup>> {
  if (!isToken(token)) return { ok: false, error: { code: "invite_not_found", message: "This invite link isn't valid. Ask for a new one.", status: 404 } };
  if (!isLongEnoughPassword(password)) return { ok: false, error: invalid({ password: `Use at least ${PASSWORD_MIN_LENGTH} characters.` }) };
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };

  const res = checked(
    await universalApi({ endpoint: `/staff/invites/${encodeURIComponent(token)}/accept`, method: "POST", data: { password }, requireAuth: false }),
    authenticatorSetup,
    "POST /staff/invites/{token}/accept",
  );
  if (res.ok) return { ok: true, data: res.data };

  const message: Record<string, string> = {
    invite_not_found: "This invite link isn't valid any more. It may have been used already. Ask for a new one.",
    invite_expired: "This invite has expired. Ask for a new one.",
  };
  return { ok: false, error: { ...res.error, message: message[res.error.code] ?? res.error.message } };
}
