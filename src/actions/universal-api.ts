import { cookies } from "next/headers";
import { parseActingAs } from "@/lib/api/acting";
import { ACCESS_COOKIE, ACT_AS_COOKIE, apiBaseUrl } from "@/lib/api/config";
import { clientIp } from "@/lib/api/client-ip";
import { errors } from "@/lib/api/errors";
import type { ApiError } from "@/types/shared";

/**
 * The one place this site calls the Vestora API. Every server action and
 * cached read goes through here, so the base URL, access token, client IP,
 * timeout and error shape are handled once.
 *
 * Deliberately NOT "use server": that would turn universalApi itself into a
 * public endpoint any visitor could call with any path, skipping the input
 * checks each action does. It still only runs on the server, because it
 * imports next/headers.
 */

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiOptions {
  endpoint: string;
  method?: HttpMethod;
  /** Sent as JSON, or as multipart/form-data when it is a FormData (photo uploads). */
  data?: unknown;
  /**
   * Send the visitor's access token as `Authorization: Bearer`. On by default;
   * nothing is sent when nobody is signed in. Turn it off for public reads
   * inside "use cache", where request cookies cannot be read.
   */
  requireAuth?: boolean;
  /**
   * Forward the visitor's IP so the API rate-limits per person, not per
   * website server. On by default; off inside "use cache" for the same reason.
   */
  forwardClientIp?: boolean;
  /** How long to wait before giving up, in milliseconds. */
  timeoutMs?: number;
  /**
   * Money-moving POSTs send an `Idempotency-Key` (a UUID made once per attempt),
   * so a retry after a timeout never moves money twice (rule 11 in
   * docs/backend-docs/00-rules.md).
   */
  idempotencyKey?: string;
  /**
   * The token from A6 (`POST /staff/auth/step-up`), sent as `Step-Up-Token`
   * on money actions and anything that can't be undone (rule S5 in
   * docs/admin/backend-docs/00-rules.md).
   */
  stepUpToken?: string;
  /** The Wallet page's unlock token, sent as `Wallet-Token`: every `/admin/treasury-wallets` call after the unlock. */
  walletToken?: string;
  /**
   * The company an admin is acting as, sent as `Act-As-Company` (rule S8).
   * Without it, `/company/*` calls use the acting-as cookie when there is one.
   */
  actAsCompany?: string;
  /**
   * Read a successful answer as plain text instead of JSON: list exports
   * answer `text/csv` (rule S14). Errors are still read as JSON.
   */
  responseType?: "json" | "text";
}

export type ApiResult<T = unknown> =
  | { ok: true; status: number; data: T; durationMs: number }
  | {
      ok: false;
      status: number;
      error: ApiError;
      /** True on a 401: the session is missing, expired or revoked. */
      unauthorized?: boolean;
      durationMs: number;
    };

/**
 * A write can take several round trips too: saving a product locks it,
 * writes it, reads it back and audits it in one transaction.
 */
const DEFAULT_TIMEOUT_MS = 30_000;
/**
 * Reads wait longer: they change nothing, and some (an investment's detail,
 * with its product's sales data) take several round trips to the database.
 */
const READ_TIMEOUT_MS = 30_000;

export async function universalApi<T = unknown>({
  endpoint,
  method = "GET",
  data,
  requireAuth = true,
  forwardClientIp = true,
  timeoutMs = method === "GET" ? READ_TIMEOUT_MS : DEFAULT_TIMEOUT_MS,
  idempotencyKey,
  stepUpToken,
  walletToken,
  actAsCompany,
  responseType = "json",
}: ApiOptions): Promise<ApiResult<T>> {
  // performance.now, not Date.now: this is only a timing, and Cache Components
  // refuses Date.now while prerendering a signed-in page.
  const startedAt = performance.now();
  const elapsed = () => Math.round(performance.now() - startedAt);
  const fail = (status: number, error: ApiError): ApiResult<T> => ({
    ok: false,
    status,
    error,
    ...(status === 401 ? { unauthorized: true } : {}),
    durationMs: elapsed(),
  });

  const base = apiBaseUrl();
  if (!base) return fail(503, errors.notConfigured());

  const headers: Record<string, string> = { Accept: responseType === "text" ? "text/csv, text/plain, application/json" : "application/json" };
  // FormData sets its own multipart Content-Type, boundary included.
  const isForm = data instanceof FormData;
  if (data !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  if (stepUpToken) headers["Step-Up-Token"] = stepUpToken;
  if (walletToken) headers["Wallet-Token"] = walletToken;
  if (actAsCompany) headers["Act-As-Company"] = actAsCompany;

  if (requireAuth) {
    const jar = await cookies();
    const token = jar.get(ACCESS_COOKIE)?.value;
    if (token) headers.Authorization = `Bearer ${token}`;
    // An admin acting as a company sends every /company/* call as that company (rule S8).
    if (!actAsCompany && endpoint.startsWith("/company/")) {
      const acting = parseActingAs(jar.get(ACT_AS_COOKIE)?.value);
      if (acting) headers["Act-As-Company"] = acting.id;
    }
  }

  if (forwardClientIp) {
    const ip = await clientIp();
    if (ip) headers["X-Forwarded-For"] = ip;
  }

  let res: Response;
  try {
    res = await fetch(`${base}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`, {
      method,
      headers,
      body: data === undefined ? undefined : isForm ? data : JSON.stringify(data),
      cache: "no-store",
      // Without this a hung backend keeps the action open and the button just spins.
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    // A timeout is not a network failure: the request may well have gone through.
    if (error instanceof DOMException && error.name === "TimeoutError") return fail(0, errors.timeout());
    return fail(0, errors.network());
  }

  const text = res.status === 204 ? "" : await res.text();
  if (res.ok && responseType === "text") return { ok: true, status: res.status, data: text as T, durationMs: elapsed() };
  let json: unknown = undefined;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      return fail(res.status, errors.unexpected(res.status));
    }
  }

  if (res.ok) {
    return { ok: true, status: res.status, data: json as T, durationMs: elapsed() };
  }

  // The API's error shape: { "error": { code: "INVALID_OTP", message, details?: { field: [messages] } } }.
  // Codes are compared in lower case across the site ("invalid_otp").
  const body = (json as { error?: ApiErrorBody } | undefined)?.error;
  const retryHeader = Number(res.headers.get("Retry-After"));
  return fail(
    res.status,
    typeof body?.code === "string"
      ? {
          code: body.code.toLowerCase(),
          // A 5xx message is written for engineers ("Unhandled exception in …"); people see ours.
          message: res.status >= 500 ? errors.unexpected(res.status).message : (body.message ?? errors.unexpected(res.status).message),
          fields: fieldMessages(body.details ?? body.fields),
          attemptsLeft: body.attemptsLeft,
          retryAfterSeconds:
            body.retryAfterSeconds ?? (Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : undefined),
          status: res.status,
        }
      : errors.unexpected(res.status),
  );
}

type ApiErrorBody = Partial<Omit<ApiError, "fields">> & {
  details?: Record<string, unknown>;
  fields?: Record<string, unknown>;
};

/** `{ mobile: ["Invalid mobile number"] }` → `{ mobile: "Invalid mobile number" }`; undefined when there are none. */
function fieldMessages(details: Record<string, unknown> | undefined): Record<string, string> | undefined {
  if (!details || typeof details !== "object") return undefined;
  const out: Record<string, string> = {};
  for (const [field, value] of Object.entries(details)) {
    const first = Array.isArray(value) ? value.find((v) => typeof v === "string") : value;
    if (typeof first === "string") out[field] = first;
  }
  return Object.keys(out).length ? out : undefined;
}
