"use server";

import { inviteErrors } from "@/lib/admins/labels";
import { invalid } from "@/lib/api/errors";
import { adminInvite } from "@/lib/api/schemas/admins";
import { staffUser } from "@/lib/api/schemas/auth";
import { apiWrite, noContent, reasonError } from "@/lib/api/write";
import { isToken } from "@/lib/utils/validation";
import type { AdminInvite, AdminInviteInput } from "@/types/admins";
import type { StaffUser } from "@/types/auth";
import type { ActionResult } from "@/types/shared";

/** Admins (A11 to A13). Each one asks for a fresh code (step-up). */

const badUser = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This account no longer exists.", status: 404 } });

const reasonOnly = (reason: string): ActionResult<never> | null => {
  const error = reasonError(reason);
  return error ? { ok: false, error: invalid({ reason: error }) } : null;
};

/** A11. Emails an invite valid for 7 days. */
export async function inviteAdmin(input: AdminInviteInput): Promise<ActionResult<AdminInvite>> {
  const fields = inviteErrors(input);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite("/admin/admins/invites", "POST", { email: input.email.trim().toLowerCase(), name: input.name.trim() }, adminInvite, { stepUp: true });
}

/**
 * A12. Suspending ends every session of that admin at once. The API refuses
 * to suspend yourself (`cannot_suspend_self`) or the last active admin
 * (`last_admin`); its message shows in the dialog.
 */
export async function setAdminSuspended(id: string, suspended: boolean, reason: string): Promise<ActionResult<StaffUser>> {
  if (!isToken(id)) return badUser();
  const bad = reasonOnly(reason);
  if (bad) return bad;
  return apiWrite(`/admin/admins/${encodeURIComponent(id)}`, "PATCH", { status: suspended ? "suspended" : "active", reason: reason.trim() }, staffUser, { stepUp: true });
}

/** A13. For admins and company users: ends their sessions, and their next sign-in sets up a new authenticator. */
export async function resetStaffTwoFactor(id: string, reason: string): Promise<ActionResult<null>> {
  if (!isToken(id)) return badUser();
  const bad = reasonOnly(reason);
  if (bad) return bad;
  return apiWrite(`/admin/admins/${encodeURIComponent(id)}/reset-2fa`, "POST", { reason: reason.trim() }, noContent, { stepUp: true });
}
