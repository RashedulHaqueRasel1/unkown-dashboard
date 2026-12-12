"use server";

import { invalid } from "@/lib/api/errors";
import { feeSettings } from "@/lib/api/schemas/settings";
import { apiWrite, reasonError } from "@/lib/api/write";
import { feeErrors, toFeeChange, type FeeInput } from "@/lib/settings/fees";
import { asText } from "@/lib/utils/validation";
import type { CurrentFees, FeeRates, FeeSettings } from "@/types/settings";
import type { ActionResult } from "@/types/shared";

/**
 * A108. Changes the fee rates, now or from 00:00 UTC on a later day. A new
 * rate applies only to investments and withdrawals started after it begins.
 * Needs a reason and a fresh code.
 */
export async function updateFees(input: FeeInput, current: CurrentFees): Promise<ActionResult<FeeSettings>> {
  const safe: FeeInput = { ...asText(input, { transactionFeePercent: "", withdrawalFeePercent: "", startDate: "", reason: "" }), starts: input?.starts === "now" ? "now" : "later" };
  const rates: FeeRates = {
    transactionFeePercent: Number(current?.transactionFeePercent),
    withdrawalFeePercent: Number(current?.withdrawalFeePercent),
    effectiveFrom: "",
  };
  const now = Date.now();
  const fields = feeErrors(safe, rates, now);
  const reason = reasonError(safe.reason);
  if (reason) fields.reason = reason;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite("/admin/settings/fees", "PUT", toFeeChange(safe, now), feeSettings, { stepUp: true });
}
