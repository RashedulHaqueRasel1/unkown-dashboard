"use server";

import { invalid } from "@/lib/api/errors";
import { application, companyCreated } from "@/lib/api/schemas/companies";
import { apiWrite, reasonError } from "@/lib/api/write";
import { isEmail, isFilled, isToken } from "@/lib/utils/validation";
import type { Application, CompanyCreated } from "@/types/companies";
import type { ActionResult } from "@/types/shared";

/** Deciding on a company application (flow F2, A18 to A21). */

const path = (id: string) => `/admin/applications/${encodeURIComponent(id)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This application no longer exists.", status: 404 } });

export type ApproveInput = { ownerEmail: string; ownerName: string; reason: string };

/** A18. Creates the company and invites its owner. */
export async function approveApplication(id: string, input: ApproveInput): Promise<ActionResult<CompanyCreated>> {
  if (!isToken(id)) return badId();
  const fields: Record<string, string> = {};
  if (!isEmail(input?.ownerEmail)) fields.ownerEmail = "Enter the owner's email address, like name@example.com.";
  if (!isFilled(input?.ownerName)) fields.ownerName = "Enter the owner's name.";
  const reason = reasonError(input?.reason, false);
  if (reason) fields.reason = reason;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };

  return apiWrite(`${path(id)}/approve`, "POST", {
    ownerEmail: input.ownerEmail.trim().toLowerCase(),
    ownerName: input.ownerName.trim(),
    reason: input.reason?.trim() || null,
  }, companyCreated);
}

/** A19. Asks the company for more information; the message is emailed to them. */
export async function requestApplicationInfo(id: string, message: string): Promise<ActionResult<Application>> {
  if (!isToken(id)) return badId();
  const text = typeof message === "string" ? message.trim() : "";
  if (text.length < 10) return { ok: false, error: invalid({ message: "Write at least 10 characters, so the company knows what to send." }) };
  if (text.length > 2000) return { ok: false, error: invalid({ message: "Keep the message under 2,000 characters." }) };
  return apiWrite(`${path(id)}/request-info`, "POST", { message: text }, application);
}

/** A20. Rejects the application; the reason is emailed to the company. */
export async function rejectApplication(id: string, reason: string): Promise<ActionResult<Application>> {
  if (!isToken(id)) return badId();
  const error = reasonError(reason);
  if (error) return { ok: false, error: invalid({ reason: error }) };
  return apiWrite(`${path(id)}/reject`, "POST", { reason: reason.trim() }, application);
}

/** A21. Closes it as a duplicate of another application or company. No email. */
export async function markApplicationDuplicate(id: string, duplicateOfId: string): Promise<ActionResult<Application>> {
  if (!isToken(id)) return badId();
  if (!isToken(duplicateOfId)) return { ok: false, error: invalid({ duplicateOfId: "Choose which one this duplicates." }) };
  return apiWrite(`${path(id)}/mark-duplicate`, "POST", { duplicateOfId }, application);
}
