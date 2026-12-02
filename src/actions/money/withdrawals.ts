"use server";

import { invalid } from "@/lib/api/errors";
import { batchResults, withdrawalAdmin } from "@/lib/api/schemas/money";
import { apiWrite, reasonError } from "@/lib/api/write";
import { BATCH_MAX, holdNoteError, investorReasonError } from "@/lib/money/form";
import { isToken } from "@/lib/utils/validation";
import type { BatchResult, WithdrawalAdmin } from "@/types/money";
import type { ActionResult } from "@/types/shared";

/**
 * Deciding withdrawals (flow F13; A89 to A92). Every withdrawal waits for an
 * admin. Approving sends money, so it takes a code and one key per attempt.
 */

const path = (id: string) => `/admin/withdrawals/${encodeURIComponent(id)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This withdrawal no longer exists.", status: 404 } });
const optionalReason = (reason: string) => (reason?.trim() ? { reason: reason.trim() } : {});

/** A89. The reason is optional and stays with staff. */
export async function approveWithdrawal(id: string, reason: string, idempotencyKey: string): Promise<ActionResult<WithdrawalAdmin>> {
  if (!isToken(id)) return badId();
  const why = reasonError(reason, false);
  if (why) return { ok: false, error: invalid({ reason: why }) };
  return apiWrite(`${path(id)}/approve`, "POST", optionalReason(reason), withdrawalAdmin, { stepUp: true, idempotencyKey });
}

/** A90. Up to 50 at once, one code; ones with a red warning are refused and must be approved one by one. */
export async function approveWithdrawals(ids: string[], reason: string, idempotencyKey: string): Promise<ActionResult<BatchResult[]>> {
  const clean = Array.isArray(ids) ? ids.filter(isToken) : [];
  if (!clean.length) return { ok: false, error: invalid({ ids: "Choose at least one withdrawal." }) };
  if (clean.length > BATCH_MAX) return { ok: false, error: invalid({ ids: `Choose at most ${BATCH_MAX} at a time.` }) };
  const why = reasonError(reason, false);
  if (why) return { ok: false, error: invalid({ reason: why }) };
  return apiWrite("/admin/withdrawals/approve-batch", "POST", { ids: clean, ...optionalReason(reason) }, batchResults, { stepUp: true, idempotencyKey });
}

/** A91. The investor reads the reason; the whole amount goes back to Available, with no fee. */
export async function rejectWithdrawal(id: string, reason: string, idempotencyKey: string): Promise<ActionResult<WithdrawalAdmin>> {
  if (!isToken(id)) return badId();
  const why = investorReasonError(reason ?? "");
  if (why) return { ok: false, error: invalid({ reason: why }) };
  return apiWrite(`${path(id)}/reject`, "POST", { reason: reason.trim() }, withdrawalAdmin, { idempotencyKey });
}

/** A92. A note for staff; the investor still sees "pending". */
export async function holdWithdrawal(id: string, note: string): Promise<ActionResult<WithdrawalAdmin>> {
  if (!isToken(id)) return badId();
  const why = holdNoteError(note ?? "");
  if (why) return { ok: false, error: invalid({ note: why }) };
  return apiWrite(`${path(id)}/hold`, "POST", { note: note.trim() }, withdrawalAdmin);
}

/** A92. Back to waiting for review. */
export async function releaseWithdrawalHold(id: string): Promise<ActionResult<WithdrawalAdmin>> {
  if (!isToken(id)) return badId();
  return apiWrite(`${path(id)}/release-hold`, "POST", {}, withdrawalAdmin);
}
