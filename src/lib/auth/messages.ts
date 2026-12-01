import type { ApiError } from "@/types/shared";

/**
 * Plain-English messages for a wrong or finished authenticator code (A2, A6).
 * `restart` means the challenge is over and the person must sign in again.
 */
export function codeError(error: ApiError): ApiError {
  if (error.code === "invalid_code") {
    const left = error.attemptsLeft;
    if (left === 0) return { ...error, restart: true, message: "That code was wrong too many times. Sign in again." };
    const tries = left === undefined ? "" : ` ${left} ${left === 1 ? "try" : "tries"} left.`;
    return { ...error, message: `That code isn't right. Check your authenticator app and try again.${tries}` };
  }
  if (["challenge_expired", "challenge_not_found", "too_many_attempts"].includes(error.code)) {
    return { ...error, restart: true, message: "That took too long or had too many tries. Sign in again." };
  }
  return error;
}
