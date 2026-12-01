"use server";

import { universalApi } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { saveStepUpToken } from "@/lib/api/cookies";
import { errors, invalid } from "@/lib/api/errors";
import { stepUpGrant } from "@/lib/api/schemas/auth";
import { codeError } from "@/lib/auth/messages";
import { isAuthCode } from "@/lib/utils/validation";
import type { StepUp } from "@/types/auth";
import type { ActionResult } from "@/types/shared";

/**
 * A6. The authenticator code again, before money actions and anything that
 * can't be undone (rule S5). The token stays in an HttpOnly cookie for its 5
 * minutes; actions that need it read it with readStepUpToken. The browser
 * only learns when it expires.
 */
export async function confirmStepUp(code: string): Promise<ActionResult<StepUp>> {
  if (!isAuthCode(code)) return { ok: false, error: invalid({ code: "Enter the 6-digit code from your authenticator app." }) };
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };

  const res = checked(
    await universalApi({ endpoint: "/staff/auth/step-up", method: "POST", data: { code } }),
    stepUpGrant,
    "POST /staff/auth/step-up",
  );
  if (!res.ok) return { ok: false, error: codeError(res.error) };

  await saveStepUpToken(res.data.stepUpToken, res.data.expiresAt);
  return { ok: true, data: { expiresAt: res.data.expiresAt } };
}
