import { isEmail, isFilled } from "@/lib/utils/validation";
import type { AdminInviteInput, AdminStatus } from "@/types/admins";

/** The Admins screen (A10 to A13): its tabs, and checking an invite before it is sent. */

export const ADMIN_STATUSES: { value: AdminStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "invited", label: "Invited" },
  { value: "suspended", label: "Suspended" },
];

/** A10 filters by `status` only: no search or sort. */
export const ADMIN_QUERY = { statuses: ADMIN_STATUSES.map((s) => s.value), sorts: [] as string[] };

export const NAME_MAX = 100;

/** What is wrong with an invite, by field; empty when it can be sent. */
export function inviteErrors(input: Partial<AdminInviteInput> | null | undefined): Record<string, string> {
  const fields: Record<string, string> = {};
  const name = input?.name;
  if (!isFilled(name)) fields.name = "Enter their name.";
  else if (name.trim().length > NAME_MAX) fields.name = `Keep the name under ${NAME_MAX} characters.`;
  if (!isEmail(input?.email)) fields.email = "Enter their email address, like name@example.com.";
  return fields;
}

/** What the screen says after a change, so the admin knows what happened to the person. */
export const statusDone = (name: string, suspended: boolean) =>
  suspended ? `${name} is suspended and signed out everywhere.` : `${name} can sign in again.`;
