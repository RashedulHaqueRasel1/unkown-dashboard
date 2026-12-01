/** Shapes shared across every feature. */

export type ApiError = {
  /** Machine-readable code, e.g. "otp_invalid". */
  code: string;
  /** Plain-English message that can be shown to the user. */
  message: string;
  /** Per-field messages for form inputs, keyed by request field name. */
  fields?: Record<string, string>;
  status?: number;
  retryAfterSeconds?: number;
  attemptsLeft?: number;
  /** On an authenticator code: the challenge is over, so the person must sign in again. */
  restart?: boolean;
};

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };
