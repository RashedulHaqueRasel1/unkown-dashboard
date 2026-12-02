"use server";

import { invalid } from "@/lib/api/errors";
import { investmentAdmin, payoutPreview } from "@/lib/api/schemas/investments";
import { apiWrite, reasonError } from "@/lib/api/write";
import { isToken } from "@/lib/utils/validation";
import type { InvestmentAdmin, PayoutPreview, PayoutRun } from "@/types/investments";
import type { ActionResult } from "@/types/shared";

/**
 * What an admin does to one investment (flow F14; A100 to A102). Payouts
 * happen by themselves; these are for the few that need a person.
 */

const path = (id: string) => `/admin/investments/${encodeURIComponent(id)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This investment no longer exists.", status: 404 } });

function runBody(input: PayoutRun) {
  return { useLatestData: input?.useLatestData === true, reason: typeof input?.reason === "string" ? input.reason.trim() : "" };
}

/** A100 with `dryRun`: the payout as it would be, changing nothing. */
export async function previewPayout(id: string, input: PayoutRun): Promise<ActionResult<PayoutPreview>> {
  if (!isToken(id)) return badId();
  const why = reasonError(input?.reason);
  if (why) return { ok: false, error: invalid({ reason: why }) };
  return apiWrite(`${path(id)}/payout`, "POST", { ...runBody(input), dryRun: true }, payoutPreview);
}

/**
 * A100 for real: pays out by the same rule, with a code and one key per
 * attempt. Missing periods are saved as zero rows and locked when
 * `useLatestData` is on.
 */
export async function runPayout(id: string, input: PayoutRun, idempotencyKey: string): Promise<ActionResult<InvestmentAdmin>> {
  if (!isToken(id)) return badId();
  const why = reasonError(input?.reason);
  if (why) return { ok: false, error: invalid({ reason: why }) };
  return apiWrite(`${path(id)}/payout`, "POST", runBody(input), investmentAdmin, { stepUp: true, idempotencyKey });
}

/** A101. The whole amount back to Available, no fee, even after the investor's 15 minutes. The investor isn't notified. */
export async function cancelInvestment(id: string, reason: string): Promise<ActionResult<InvestmentAdmin>> {
  if (!isToken(id)) return badId();
  const why = reasonError(reason);
  if (why) return { ok: false, error: invalid({ reason: why }) };
  return apiWrite(`${path(id)}/cancel`, "POST", { reason: reason.trim() }, investmentAdmin, { stepUp: true });
}

/** A102. */
export async function setAutoRenew(id: string, autoRenew: boolean, reason: string): Promise<ActionResult<InvestmentAdmin>> {
  if (!isToken(id)) return badId();
  const why = reasonError(reason);
  if (why) return { ok: false, error: invalid({ reason: why }) };
  return apiWrite(path(id), "PATCH", { autoRenew: autoRenew === true, reason: reason.trim() }, investmentAdmin);
}
