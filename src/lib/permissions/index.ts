import type { StaffUser } from "@/types/auth";

/**
 * Who can do what (docs/admin/backend-docs/01-auth-roles-audit.md,
 * "Permissions"). The console shows or hides actions by this list; the
 * backend checks it again on every call (rule S4). Permissions are named by
 * action, never "is admin", so roles can be split later without code changes.
 */

export const COMPANY_PERMISSIONS = [
  "company.profile.edit",
  "company.team.manage",
  "product.create",
  "product.edit_draft",
  "product.submit",
  "campaign.pause",
  "campaign.request",
  "sales.write",
  "content.write",
  "company.audit.read",
] as const;

export const ADMIN_PERMISSIONS = [
  "admin.manage",
  "audit.read",
  "application.review",
  "company.manage",
  "product.review",
  "request.decide",
  "campaign.manage",
  "sales.release",
  "unit_value.edit",
  "content.moderate",
  "investor.read",
  "investor.edit",
  "investor.freeze",
  "kyc.review",
  "investor.act_as",
  "deposit.manage",
  "withdrawal.approve",
  "investor.adjust_balance",
  "settings.networks",
  "investment.read",
  "payout.run",
  "investment.cancel",
  "test.controls",
  "settings.fees",
  "settings.rules",
  "emergency.switch",
  "message.send",
  "dashboard.read",
  "treasury.read",
  "treasury.manage",
  "wallet.manage",
  "company.funding",
] as const;

export type Permission = (typeof COMPANY_PERMISSIONS)[number] | (typeof ADMIN_PERMISSIONS)[number];

const adminOnly = new Set<string>(ADMIN_PERMISSIONS);

/**
 * Whether this person may do it. `"*"` grants everything (admins today).
 * Admin permissions never apply to a company user, whatever their list says.
 */
export function can(user: Pick<StaffUser, "kind" | "permissions">, permission: Permission): boolean {
  if (user.kind !== "admin" && adminOnly.has(permission)) return false;
  return user.permissions.includes("*") || user.permissions.includes(permission);
}

export const isAdmin = (user: Pick<StaffUser, "kind">) => user.kind === "admin";

export const isCompanyOwner = (user: Pick<StaffUser, "kind" | "companyRole">) =>
  user.kind === "company_user" && user.companyRole === "owner";

/** Test controls only ever show in a test environment (rule S11), and only to someone allowed to use them. */
export const showsTestControls = (user: Pick<StaffUser, "kind" | "permissions" | "environment">) =>
  user.environment === "test" && can(user, "test.controls");
