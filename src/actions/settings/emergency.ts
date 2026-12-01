"use server";

import { invalid } from "@/lib/api/errors";
import { emergency } from "@/lib/api/schemas/settings";
import { apiWrite, reasonError } from "@/lib/api/write";
import { EMERGENCY_CONFIRM_TEXT, NOTICE_MAX, turnsOn } from "@/lib/settings/emergency";
import type { Emergency } from "@/types/settings";
import type { ActionResult } from "@/types/shared";

export type EmergencyInput = Pick<Emergency, "pauseInvestments" | "pauseDeposits" | "pauseWithdrawals"> & {
  platformNotice: string;
  reason: string;
  confirmText: string;
};

/**
 * A110. Changes the emergency switches (flow F7). Every change needs a reason
 * and a fresh authenticator code; turning any switch on also needs
 * "PAUSE ALL" typed. Every admin is emailed.
 */
export async function updateEmergency(input: EmergencyInput, current: Pick<Emergency, "pauseInvestments" | "pauseDeposits" | "pauseWithdrawals">): Promise<ActionResult<Emergency>> {
  const fields: Record<string, string> = {};
  const reason = reasonError(input?.reason);
  if (reason) fields.reason = reason;
  const notice = (input?.platformNotice ?? "").trim();
  if (notice.length > NOTICE_MAX) fields.platformNotice = `Keep the message under ${NOTICE_MAX} characters.`;
  const on = turnsOn(input, current);
  if (on && (input?.confirmText ?? "").trim() !== EMERGENCY_CONFIRM_TEXT) fields.confirmText = `Type ${EMERGENCY_CONFIRM_TEXT} to confirm.`;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };

  const body: Record<string, unknown> = {
    pauseInvestments: input.pauseInvestments === true,
    pauseDeposits: input.pauseDeposits === true,
    pauseWithdrawals: input.pauseWithdrawals === true,
    platformNotice: notice || null,
    reason: input.reason.trim(),
  };
  if (on) body.confirmText = EMERGENCY_CONFIRM_TEXT;
  return apiWrite("/admin/emergency", "PUT", body, emergency, { stepUp: true });
}
