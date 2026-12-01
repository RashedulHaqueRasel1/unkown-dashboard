import { notFound, redirect } from "next/navigation";
import { getViewer, type Viewer } from "@/lib/api/staff-data";
import { currentPortal } from "@/lib/auth/current-portal";
import { kindFor } from "@/lib/auth/portal";
import { can, type Permission } from "@/lib/permissions";
import type { Portal } from "@/types/auth";

export type SignedInViewer = Exclude<Viewer, { state: "signed_out" }>;

/**
 * The check every console screen runs before it reads any data. proxy.ts
 * already turned away visitors with no session cookie; this catches a cookie
 * the API no longer accepts and sends them to sign in.
 *
 * A screen that only one portal has passes `portal`; one behind a permission
 * passes `permission`. Either mismatch is a 404, not a 403, so nobody learns
 * the page exists (plan, section 4).
 */
export async function requireStaff(options: { portal?: Portal; permission?: Permission } = {}): Promise<SignedInViewer> {
  const viewer = await getViewer();
  if (viewer.state === "signed_out") redirect("/login");
  if (viewer.state === "unavailable") return viewer;

  const portal = await currentPortal();
  // Cookies are per subdomain, so this only trips on a misconfigured host; never show one portal's account in the other.
  if (viewer.user.kind !== kindFor(portal)) notFound();
  if (options.portal && options.portal !== portal) notFound();
  if (options.permission && !can(viewer.user, options.permission)) notFound();
  return viewer;
}
