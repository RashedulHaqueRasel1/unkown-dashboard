import type { Portal, StaffKind } from "@/types/auth";

/**
 * One app, two subdomains (plan, section 4): `adminzx.<domain>` is the admin
 * console and `company.<domain>` the company portal. Locally the same works on
 * `adminzx.localhost` and `company.localhost`. Any other host (plain
 * `localhost`, a preview URL) uses DEFAULT_PORTAL, and admin without it.
 */
export function portalFromHost(host: string | null | undefined, fallback: string | undefined = process.env.DEFAULT_PORTAL): Portal {
  const first = (host ?? "").toLowerCase().split(".")[0];
  if (first === "adminzx") return "admin";
  if (first === "company") return "company";
  return fallback === "company" ? "company" : "admin";
}

/** The kind of account that may use a portal. */
export const kindFor = (portal: Portal): StaffKind => (portal === "admin" ? "admin" : "company_user");

/** Only same-site paths are followed after sign-in, never a full URL from the query. */
export function safeRedirect(target: string | null | undefined, fallback = "/"): string {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return fallback;
  return target;
}

/** The sign-in page, coming back to `path` afterwards. */
export function signInPathFor(path: string, search = ""): string {
  const back = `${path}${search}`;
  return back === "/" ? "/login" : `/login?redirect=${encodeURIComponent(back)}`;
}

/** Pages anyone can open: sign-in and invites. Everything else needs a session. */
export function isPublicPath(path: string): boolean {
  return path === "/login" || path.startsWith("/invite/");
}
