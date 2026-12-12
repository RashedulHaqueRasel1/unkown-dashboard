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

/** A page of a list (rule S13): `total` only when the endpoint sends it. */
/** `prevCursor` and `offset` come only from lists that page by position (the admin tables). */
export type Page<T> = { data: T[]; nextCursor: string | null; total: number | null; prevCursor?: string | null; offset?: number | null };

/** What a list screen asks for: from the address, so a filtered view can be shared as a link. */
export type ListQuery = {
  status: string | null;
  q: string | null;
  sort: string | null;
  cursor: string | null;
  limit: number;
  /** A screen's own filters (coin, network, dates), only the allowed ones. */
  filters?: Record<string, string>;
};

/** A list's own filter beside its status tabs: a choice (coin, network) or a day. */
export type ListFilter =
  | { key: string; label: string; type: "select"; options: { value: string; label: string }[] }
  | { key: string; label: string; type: "date" };

/** A short message in the corner after an action (components/ui/Toast). */
export type ToastMessage = { tone: "success" | "error"; text: string; id: number };
