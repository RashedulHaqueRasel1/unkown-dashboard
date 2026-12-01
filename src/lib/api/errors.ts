import type { ApiError } from "@/types/shared";

/** The errors this site reports itself, in the spec's error shape. */
export const errors = {
  notConfigured: (): ApiError => ({
    code: "api_not_configured",
    message: "This service isn't connected yet. Please try again later.",
    status: 503,
  }),
  network: (): ApiError => ({
    code: "network_error",
    message: "We couldn't reach our servers. Check your connection and try again.",
    status: 0,
  }),
  timeout: (): ApiError => ({
    code: "timeout",
    message: "The server took too long to respond. It may still have gone through, so check before trying again.",
    status: 0,
  }),
  /** The API answered, but not in the shape docs/backend-docs promises. */
  contractMismatch: (): ApiError => ({
    code: "contract_mismatch",
    message: "We got an answer we didn't expect from our servers. Please try again in a moment.",
    status: 502,
  }),
  unexpected: (status: number): ApiError => ({
    code: status >= 500 ? "server_error" : "unexpected_response",
    message: "Something went wrong on our side. Please try again in a moment.",
    status,
  }),
};

/** A 422 built from per-field messages; the first one doubles as the summary. */
export function invalid(fields: Record<string, string>): ApiError {
  return { code: "validation_failed", message: Object.values(fields)[0] ?? "Please check the highlighted fields.", fields, status: 422 };
}
