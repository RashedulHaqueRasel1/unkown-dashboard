"use server";

import { invalid } from "@/lib/api/errors";
import { kycReview } from "@/lib/api/schemas/investors";
import { apiWrite, reasonError } from "@/lib/api/write";
import { rejectErrors, toRejection, type RejectInput } from "@/lib/investors/form";
import { isToken } from "@/lib/utils/validation";
import type { KycReview } from "@/types/investors";
import type { ActionResult } from "@/types/shared";

/** Identity-check decisions (flow F11; A77 to A79). */

const path = (investorId: string) => `/admin/kyc/${encodeURIComponent(investorId)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This identity check no longer exists.", status: 404 } });

/** A77. The investor can invest; they're told, with a link back to the product they came from. */
export async function approveKyc(investorId: string, reason: string): Promise<ActionResult<KycReview>> {
  if (!isToken(investorId)) return badId();
  const error = reasonError(reason, false);
  if (error) return { ok: false, error: invalid({ reason: error }) };
  return apiWrite(`${path(investorId)}/approve`, "POST", reason?.trim() ? { reason: reason.trim() } : {}, kycReview);
}

/** A78. A listed reason, or the admin's own words with the step to redo. The investor reads it. */
export async function rejectKyc(investorId: string, input: RejectInput): Promise<ActionResult<KycReview>> {
  if (!isToken(investorId)) return badId();
  const fields = rejectErrors(input);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`${path(investorId)}/reject`, "POST", toRejection(input), kycReview);
}

/** A79. For an approved check found false later. Also puts the account on hold, without telling the investor. */
export async function revokeKyc(investorId: string, reason: string): Promise<ActionResult<KycReview>> {
  if (!isToken(investorId)) return badId();
  const error = reasonError(reason);
  if (error) return { ok: false, error: invalid({ reason: error }) };
  return apiWrite(`${path(investorId)}/revoke`, "POST", { reason: reason.trim() }, kycReview, { stepUp: true });
}
