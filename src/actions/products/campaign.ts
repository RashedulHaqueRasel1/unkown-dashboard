"use server";

import { invalid } from "@/lib/api/errors";
import { campaignChange, changeRequest, productAdmin } from "@/lib/api/schemas/products";
import { apiWrite, noContent, reasonError } from "@/lib/api/write";
import { approvalNeedsStepUp } from "@/lib/products/campaign";
import { isToken } from "@/lib/utils/validation";
import type { CampaignChange, ChangeRequest, ProductAdmin, RequestType } from "@/types/products";
import type { ActionResult } from "@/types/shared";

/**
 * Campaign on and off, and requests (flow F6; A42 to A49). A company owner
 * pauses at once; everything else from them is a request an admin decides.
 * An admin's call applies at once (rule S8). `companyId` is the product's
 * company, for an admin who isn't acting as it.
 */

const path = (id: string) => `/company/products/${encodeURIComponent(id)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This product no longer exists.", status: 404 } });
const badReason = (reason: string): ActionResult<never> | null => {
  const error = reasonError(reason);
  return error ? { ok: false, error: invalid({ reason: error }) } : null;
};
const as = (companyId?: string) => (companyId && isToken(companyId) ? { actAsCompany: companyId } : {});

/** A42. Pauses at once, no approval: new investments stop, running ones carry on, every admin is emailed. */
export async function pauseCampaign(id: string, reason: string, companyId?: string): Promise<ActionResult<ProductAdmin>> {
  if (!isToken(id)) return badId();
  return badReason(reason) ?? apiWrite(`${path(id)}/campaign/pause`, "POST", { reason: reason.trim() }, productAdmin, as(companyId));
}

/** A43. An owner asks to resume (a request); an admin resumes at once. */
export async function resumeCampaign(id: string, reason: string, companyId?: string): Promise<ActionResult<CampaignChange>> {
  if (!isToken(id)) return badId();
  return badReason(reason) ?? apiWrite(`${path(id)}/campaign/resume`, "POST", { reason: reason.trim() }, campaignChange, as(companyId));
}

/**
 * A49. An owner asks to close; an admin closes at once, with a fresh code and
 * the product's name typed to confirm. A closed campaign never opens again.
 */
export async function closeCampaign(
  id: string,
  input: { reason: string; confirmName: string; productName: string },
  companyId?: string,
): Promise<ActionResult<CampaignChange>> {
  if (!isToken(id)) return badId();
  const fields: Record<string, string> = {};
  const reason = reasonError(input?.reason);
  if (reason) fields.reason = reason;
  if ((input?.confirmName ?? "").trim() !== input?.productName) fields.confirmName = `Type ${input?.productName} exactly to confirm.`;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(
    `${path(id)}/campaign/close`,
    "POST",
    { reason: input.reason.trim(), confirmName: input.confirmName.trim() },
    campaignChange,
    { ...as(companyId), stepUp: true },
  );
}

/**
 * A44. A change to terms, or removing a risk: a request for an owner, applied
 * at once for an admin. `changes` holds the new values by field path.
 */
export async function requestChange(
  id: string,
  input: { type: Extract<RequestType, "change_terms" | "remove_risk">; changes: Record<string, unknown>; reason: string },
  companyId?: string,
): Promise<ActionResult<CampaignChange>> {
  if (!isToken(id)) return badId();
  if (input?.type !== "change_terms" && input?.type !== "remove_risk") return { ok: false, error: invalid({ type: "Choose what to change." }) };
  const changes = input.changes && typeof input.changes === "object" ? input.changes : {};
  if (Object.keys(changes).length === 0) return { ok: false, error: invalid({ changes: "Change at least one value first." }) };
  const bad = badReason(input.reason);
  if (bad) return bad;
  return apiWrite(`${path(id)}/requests`, "POST", { type: input.type, changes, reason: input.reason.trim() }, campaignChange, as(companyId));
}

/** A45. Cancels a pending request; the campaign stays as it is. */
export async function cancelRequest(requestId: string): Promise<ActionResult<null>> {
  if (!isToken(requestId)) return { ok: false, error: { code: "not_found", message: "This request no longer exists.", status: 404 } };
  return apiWrite(`/company/requests/${encodeURIComponent(requestId)}`, "DELETE", undefined, noContent);
}

/** A47. Applies a request. Changing terms, closing and a correction need a fresh authenticator code. */
export async function approveRequest(requestId: string, input: { type: RequestType; reason: string }): Promise<ActionResult<ChangeRequest>> {
  if (!isToken(requestId)) return { ok: false, error: { code: "not_found", message: "This request no longer exists.", status: 404 } };
  const reason = typeof input?.reason === "string" ? input.reason.trim() : "";
  if (reason.length > 500) return { ok: false, error: invalid({ reason: "Keep the reason under 500 characters." }) };
  const stepUp = approvalNeedsStepUp(input?.type);
  return apiWrite(`/admin/requests/${encodeURIComponent(requestId)}/approve`, "POST", reason ? { reason } : {}, changeRequest, { stepUp });
}

/** A48. Refuses it; the reason is emailed to the company. */
export async function rejectRequest(requestId: string, reason: string): Promise<ActionResult<ChangeRequest>> {
  if (!isToken(requestId)) return { ok: false, error: { code: "not_found", message: "This request no longer exists.", status: 404 } };
  return badReason(reason) ?? apiWrite(`/admin/requests/${encodeURIComponent(requestId)}/reject`, "POST", { reason: reason.trim() }, changeRequest);
}
