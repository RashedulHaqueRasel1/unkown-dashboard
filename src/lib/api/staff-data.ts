import { cache } from "react";
import { universalApi, type ApiResult } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { readSession } from "@/lib/api/cookies";
import { errors } from "@/lib/api/errors";
import { invite, staffUser } from "@/lib/api/schemas/auth";
import { isToken } from "@/lib/utils/validation";
import type { Invite, StaffUser } from "@/types/auth";
import type { ApiError } from "@/types/shared";

/**
 * Reads for the console. Server-only: server components call these directly.
 * Each one is wrapped in React `cache`, so the layout and the page share one
 * API call per request. There is no sample data: without an API, or when the
 * answer doesn't match docs/admin/backend-docs, the screen shows its error state.
 */

export type Viewer =
  | { state: "signed_out" }
  | { state: "unavailable"; error: ApiError }
  | { state: "signed_in"; user: StaffUser };

/**
 * A5. Who is looking at the console. Cookies can't be changed while a page
 * renders, so an expired session is reported as signed out and the page sends
 * the visitor to sign in.
 */
export const getViewer = cache(async (): Promise<Viewer> => {
  const session = await readSession();
  if (!session) return { state: "signed_out" };
  if (!isApiConfigured()) return { state: "unavailable", error: errors.notConfigured() };

  const res = checked(await universalApi({ endpoint: "/staff/me" }), staffUser, "GET /staff/me");
  if (res.ok) return { state: "signed_in", user: res.data };
  if (res.unauthorized) return { state: "signed_out" };
  return { state: "unavailable", error: res.error };
});

/** A7. The invite behind a link. `404 invite_not_found` and `410 invite_expired` come back as errors. */
export const getInvite = cache(async (token: string): Promise<ApiResult<Invite>> => {
  if (!isToken(token)) return { ok: false, status: 404, error: { code: "invite_not_found", message: "This invite link isn't valid.", status: 404 }, durationMs: 0 };
  if (!isApiConfigured()) return { ok: false, status: 503, error: errors.notConfigured(), durationMs: 0 };
  return checked(
    await universalApi({ endpoint: `/staff/invites/${encodeURIComponent(token)}`, requireAuth: false }),
    invite,
    "GET /staff/invites/{token}",
  );
});
