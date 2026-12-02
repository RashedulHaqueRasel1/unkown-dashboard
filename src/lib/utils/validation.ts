/** Small input checks shared by server actions and form hooks. */

export const isFilled = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

/** A plausible email: something@something.tld. The API has the final say. */
export const isEmail = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/** The 6-digit authenticator code (TOTP). */
export const AUTH_CODE_LENGTH = 6;
export const isAuthCode = (value: unknown): value is string => typeof value === "string" && /^\d{6}$/.test(value);

/** Staff passwords are at least 12 characters (A8). */
export const PASSWORD_MIN_LENGTH = 12;
export const isLongEnoughPassword = (value: unknown): value is string =>
  typeof value === "string" && value.length >= PASSWORD_MIN_LENGTH;

/** Tokens from links and challenges: non-empty and not absurdly long. */
export const isToken = (value: unknown): value is string => isFilled(value) && value.length <= 500;

/**
 * A form's fields as the action expects them, whatever the client sent:
 * strings stay strings, anything else becomes "" (or false where the shape
 * has a boolean). Fields not in `shape` are dropped.
 */
export function asText<T extends Record<string, unknown>>(input: unknown, shape: T): T {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, fallback] of Object.entries(shape)) out[key] = typeof fallback === "boolean" ? raw[key] === true : typeof raw[key] === "string" ? raw[key] : "";
  return out as T;
}
