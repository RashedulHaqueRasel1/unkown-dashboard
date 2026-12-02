import type { StaffUser } from "@/types/auth";

/** The Admins screen (A10 to A13). An admin on the list is a `StaffUser` with `kind: "admin"`. */

export type AdminStatus = StaffUser["status"];

/** Who to invite (A11). */
export type AdminInviteInput = { email: string; name: string };

/**
 * A11's answer. The docs say only "the invite", so this reads the fields the
 * screen needs and that A7's invite also has.
 */
export type AdminInvite = { email: string; name: string; expiresAt: string };

/** Whose account an action is for: an admin, or a company user (A13 serves both). */
export type StaffTarget = Pick<StaffUser, "id" | "name" | "status">;
