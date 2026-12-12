/**
 * Settings for talking to the Vestora API. The requests themselves go through
 * universalApi in src/actions/universal-api.ts.
 *
 * Set API_BASE_URL (e.g. https://api.vestora.example/api) and every action
 * talks to the real backend. Leave it unset and the actions answer "This
 * service isn't connected yet". The console has no sample data.
 */

/**
 * Staff sign in with a short-lived access token (sent as
 * `Authorization: Bearer …`) and a one-time refresh token
 * (docs/admin/backend-docs/01-auth-roles-audit.md). The console keeps both in
 * HttpOnly cookies on its own domain, so browser scripts never see them.
 * The names differ from the investor app's because staff and investor
 * sessions are separate (rule S2 in docs/admin/backend-docs/00-rules.md).
 */
export const ACCESS_COOKIE = "vestora_staff_access";
export const REFRESH_COOKIE = "vestora_staff_refresh";
/** The step-up token from A6, good for 5 minutes of money actions (rule S5). */
export const STEP_UP_COOKIE = "vestora_staff_step_up";
/** The company an admin is acting as (flow F10, rule S8). Ends after 30 minutes without a request. */
export const ACT_AS_COOKIE = "vestora_staff_act_as";
/** The Wallet page's own unlock: an authenticator code good for 10 minutes, sent as `Wallet-Token`. */
export const WALLET_COOKIE = "vestora_staff_wallet";

/** The API base URL without a trailing slash, or null when no backend is configured. */
export function apiBaseUrl(): string | null {
  const url = process.env.API_BASE_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

export const isApiConfigured = () => apiBaseUrl() !== null;
