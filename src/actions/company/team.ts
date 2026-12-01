"use server";

import { invalid } from "@/lib/api/errors";
import { teamMember } from "@/lib/api/schemas/companies";
import { apiWrite, noContent } from "@/lib/api/write";
import { isEmail, isFilled, isToken } from "@/lib/utils/validation";
import type { TeamMember, TeamRole } from "@/types/companies";
import type { ActionResult } from "@/types/shared";

/** The company's team (flow F4, A31 to A33): owners, and admins acting as the company. */

const isRole = (role: unknown): role is TeamRole => role === "owner" || role === "member";
const badUser = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This person is no longer on the team.", status: 404 } });
const path = (userId: string) => `/company/team/${encodeURIComponent(userId)}`;

/** A31. Emails an invite valid for 7 days. */
export async function inviteMember(input: { email: string; name: string; role: TeamRole }): Promise<ActionResult<TeamMember>> {
  const fields: Record<string, string> = {};
  if (!isEmail(input?.email)) fields.email = "Enter their email address, like name@example.com.";
  if (!isFilled(input?.name)) fields.name = "Enter their name.";
  if (!isRole(input?.role)) fields.role = "Choose owner or member.";
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite("/company/team/invites", "POST", { email: input.email.trim().toLowerCase(), name: input.name.trim(), role: input.role }, teamMember);
}

/** A32. */
export async function changeMemberRole(userId: string, role: TeamRole): Promise<ActionResult<TeamMember>> {
  if (!isToken(userId)) return badUser();
  if (!isRole(role)) return { ok: false, error: invalid({ role: "Choose owner or member." }) };
  return apiWrite(path(userId), "PATCH", { role }, teamMember);
}

/** A33. Ends their sessions at once. */
export async function removeMember(userId: string): Promise<ActionResult<null>> {
  if (!isToken(userId)) return badUser();
  return apiWrite(path(userId), "DELETE", undefined, noContent);
}
