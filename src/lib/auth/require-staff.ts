import { notFound, redirect } from "next/navigation";
import { readActingAs } from "@/lib/api/cookies";
import { getViewer } from "@/lib/api/staff-data";
import { currentPortal } from "@/lib/auth/current-portal";
import { kindFor } from "@/lib/auth/portal";
import { can, type Permission } from "@/lib/permissions";
import type { StaffUser } from "@/types/auth";
import type { ActingAs } from "@/types/companies";
import type { ApiError } from "@/types/shared";

/**
 * Who is using the console. `actingAs` is set when an admin is acting as a
 * company (flow F10): they then see the company's menu and screens.
 */
export type Console =
  | { state: "unavailable"; error: ApiError }
  | { state: "signed_in"; user: StaffUser; actingAs: ActingAs | null };

/** Which screens: admin-only ones, or the company's own (company users, and admins acting as one). */
export type Area = "admin" | "company";

/** Whether this person sees the company's screens: a company user, or an admin acting as a company. */
export const seesCompany = (user: StaffUser, actingAs: ActingAs | null) => user.kind === "company_user" || actingAs !== null;

/**
 * The check every console screen runs before it reads any data. proxy.ts
 * already turned away visitors with no session cookie; this catches a cookie
 * the API no longer accepts and sends them to sign in.
 *
 * A screen for one area passes `area`; one behind a permission passes
 * `permission`. Either mismatch is a 404, not a 403, so nobody learns the
 * page exists (plan, section 4).
 */
export async function requireStaff(options: { area?: Area; permission?: Permission } = {}): Promise<Console> {
  const viewer = await getViewer();
  if (viewer.state === "signed_out") redirect("/login");
  if (viewer.state === "unavailable") return viewer;

  const { user } = viewer;
  const portal = await currentPortal();
  // Cookies are per subdomain, so this only trips on a misconfigured host; never show one portal's account in the other.
  if (user.kind !== kindFor(portal)) notFound();

  // Only admins act as a company; a stray cookie on a company account means nothing.
  const actingAs = user.kind === "admin" ? await readActingAs() : null;

  if (options.area === "admin" && user.kind !== "admin") notFound();
  if (options.area === "company" && !seesCompany(user, actingAs)) notFound();
  if (options.permission && !can(user, options.permission)) notFound();
  return { state: "signed_in", user, actingAs };
}
