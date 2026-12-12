"use server";

import { clearActingAs, readActingAs, saveActingAs } from "@/lib/api/cookies";
import { invalid } from "@/lib/api/errors";
import { companyAdmin, companyCreated } from "@/lib/api/schemas/companies";
import { getViewer } from "@/lib/api/staff-data";
import { apiWrite, noContent, reasonError } from "@/lib/api/write";
import { can } from "@/lib/permissions";
import { isEmail, isFilled, isToken } from "@/lib/utils/validation";
import { profileErrors, type ProfileInput, toProfileChanges } from "@/lib/companies/profile";
import type { ActingAs, AdminCompanyChanges, CompanyAdmin, CompanyCreated, TrustCheck } from "@/types/companies";
import type { ActionResult } from "@/types/shared";

/** Running companies as an admin (flows F3, F10; A23 to A27). */

const path = (id: string) => `/admin/companies/${encodeURIComponent(id)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This company no longer exists.", status: 404 } });

export type CreateCompanyInput = ProfileInput & {
  registrationNumber: string;
  /** Admin-only: the Verified badge and what was checked, set at once for a company met in person. */
  verified: boolean;
  trustChecks: TrustCheck[];
  ownerEmail: string;
  ownerName: string;
  reason: string;
};

/** A23. A company without an application (testing, or one met by phone). Invites the owner. */
export async function createCompany(input: CreateCompanyInput): Promise<ActionResult<CompanyCreated>> {
  const fields = profileErrors(input);
  if (!isFilled(input?.name)) fields.name = "Enter the company's name.";
  if (!isFilled(input?.category)) fields.category = "Choose what the company sells.";
  if (!isFilled(input?.registrationNumber)) fields.registrationNumber = "Enter the registration number.";
  if (!isEmail(input?.ownerEmail)) fields.ownerEmail = "Enter the owner's email address, like name@example.com.";
  if (!isFilled(input?.ownerName)) fields.ownerName = "Enter the owner's name.";
  const reason = reasonError(input?.reason);
  if (reason) fields.reason = reason;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };

  return apiWrite("/admin/companies", "POST", {
    ...toProfileChanges(input),
    registrationNumber: input.registrationNumber.trim(),
    verified: input.verified === true,
    trustChecks: Array.isArray(input.trustChecks) ? input.trustChecks : [],
    ownerEmail: input.ownerEmail.trim().toLowerCase(),
    ownerName: input.ownerName.trim(),
    reason: input.reason.trim(),
  }, companyCreated);
}

/** A25. The fields only an admin may change: verified badge, address name, registration number. */
export async function updateCompanyAdmin(id: string, changes: AdminCompanyChanges & { reason: string }): Promise<ActionResult<CompanyAdmin>> {
  if (!isToken(id)) return badId();
  const fields: Record<string, string> = {};
  if (changes.slug !== undefined && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(changes.slug)) fields.slug = "Use lower-case letters, numbers and single hyphens, like dhaka-tea-co.";
  if (changes.registrationNumber !== undefined && !isFilled(changes.registrationNumber)) fields.registrationNumber = "Enter the registration number.";
  const reason = reasonError(changes.reason);
  if (reason) fields.reason = reason;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };

  const body: Record<string, unknown> = { reason: changes.reason.trim() };
  if (changes.verified !== undefined) body.verified = changes.verified === true;
  if (changes.slug !== undefined) body.slug = changes.slug;
  if (changes.registrationNumber !== undefined) body.registrationNumber = changes.registrationNumber?.trim();
  if (changes.trustChecks !== undefined) body.trustChecks = changes.trustChecks;
  return apiWrite(path(id), "PATCH", body, companyAdmin);
}

/** A26. Suspending signs out every user of the company; running campaigns are not touched. */
export async function setCompanySuspended(id: string, suspended: boolean, reason: string): Promise<ActionResult<CompanyAdmin>> {
  if (!isToken(id)) return badId();
  const error = reasonError(reason);
  if (error) return { ok: false, error: invalid({ reason: error }) };
  return apiWrite(`${path(id)}/${suspended ? "suspend" : "reactivate"}`, "POST", { reason: reason.trim() }, companyAdmin);
}

/** A27. Invites a new owner, or makes a team member owner, when the only owner has left. The invite it answers isn't needed here. */
export async function setCompanyOwner(id: string, input: { email: string; name: string; reason: string }): Promise<ActionResult<null>> {
  if (!isToken(id)) return badId();
  const fields: Record<string, string> = {};
  if (!isEmail(input?.email)) fields.email = "Enter the new owner's email address, like name@example.com.";
  if (!isFilled(input?.name)) fields.name = "Enter the new owner's name.";
  const reason = reasonError(input?.reason);
  if (reason) fields.reason = reason;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`${path(id)}/owner`, "POST", { email: input.email.trim().toLowerCase(), name: input.name.trim(), reason: input.reason.trim() }, noContent);
}

/**
 * Starts acting as a company (flow F10): the admin sees and uses the
 * company's screens, and every /company/* call goes as that company.
 */
export async function startActingAs(id: string): Promise<ActionResult<ActingAs>> {
  if (!isToken(id)) return badId();
  const viewer = await getViewer();
  if (viewer.state !== "signed_in" || !can(viewer.user, "company.manage")) {
    return { ok: false, error: { code: "forbidden", message: "You don't have permission to do this.", status: 403 } };
  }
  const res = await apiWrite(path(id), "GET", undefined, companyAdmin);
  if (!res.ok) return res;
  const acting = { id: res.data.id, name: res.data.name };
  await saveActingAs(acting);
  return { ok: true, data: acting };
}

/** Stops acting as a company. Answers which company it was, to go back to its page. */
export async function stopActingAs(): Promise<ActionResult<ActingAs | null>> {
  const acting = await readActingAs();
  await clearActingAs();
  return { ok: true, data: acting };
}
