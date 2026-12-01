/**
 * Small, dependency-free decoders that check API responses at the boundary.
 *
 * TypeScript types disappear at runtime, so `res.data as Wallet` trusts the
 * backend blindly: a renamed field or a string where a number should be
 * crashes a page somewhere deep in a component. A decoder checks the shape
 * once, when the response arrives. A mismatch becomes a normal API error
 * (the page shows its error state) and the server log names the exact field.
 *
 *   const wallet = object({ currency: string, availableCents: integer });
 *   const result = wallet(json);            // { ok: true, value } or { ok: false, path, expected, received }
 *
 * Rules the decoders follow, matching docs/backend-docs/00-rules.md:
 * - Extra fields the frontend doesn't know are ignored, so the backend can add
 *   fields at any time.
 * - Missing or wrong-type fields fail, with the path ("$.items[2].amountCents").
 * - `oneOf` can map an unknown enum value to a safe fallback instead of failing.
 */

export type DecodeFailure = { ok: false; path: string; expected: string; received: string };
export type DecodeResult<T> = { ok: true; value: T } | DecodeFailure;
export type Decoder<T> = (input: unknown, path?: string) => DecodeResult<T>;
export type Infer<D> = D extends Decoder<infer T> ? T : never;

const ROOT = "$";

export function describe(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "missing";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number" && !Number.isFinite(value)) return String(value);
  return typeof value;
}

const ok = <T>(value: T): DecodeResult<T> => ({ ok: true, value });
const fail = (path: string, expected: string, input: unknown): DecodeFailure => ({
  ok: false,
  path,
  expected,
  received: describe(input),
});

/* ----------------------------------------------------------------------------
 * Primitives
 * ------------------------------------------------------------------------- */

export const string: Decoder<string> = (input, path = ROOT) =>
  typeof input === "string" ? ok(input) : fail(path, "string", input);

export const number: Decoder<number> = (input, path = ROOT) =>
  typeof input === "number" && Number.isFinite(input) ? ok(input) : fail(path, "number", input);

/** Whole numbers only: every money amount is integer minor units (cents). */
export const integer: Decoder<number> = (input, path = ROOT) =>
  typeof input === "number" && Number.isSafeInteger(input) ? ok(input) : fail(path, "integer", input);

export const boolean: Decoder<boolean> = (input, path = ROOT) =>
  typeof input === "boolean" ? ok(input) : fail(path, "boolean", input);

/** An ISO 8601 date-time string that Date.parse understands. Kept as the string. */
export const isoDateTime: Decoder<string> = (input, path = ROOT) =>
  typeof input === "string" && !Number.isNaN(Date.parse(input))
    ? ok(input)
    : fail(path, "ISO 8601 date-time", input);

/** A plain calendar date, "YYYY-MM-DD" (a date of birth), that is a real day. */
export const isoDate: Decoder<string> = (input, path = ROOT) =>
  isCalendarDate(input) ? ok(input) : fail(path, "date YYYY-MM-DD", input);

/** True for "2026-02-28", false for "2026-02-30" or "28/02/2026". */
export function isCalendarDate(input: unknown): input is string {
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input)) return false;
  const [y, m, d] = input.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * One of a fixed set of strings. With a fallback, an unknown value (one the
 * backend added later) decodes to the fallback instead of failing.
 */
export function oneOf<const T extends string>(values: readonly T[], fallback?: T): Decoder<T> {
  const allowed = new Set<string>(values);
  return (input, path = ROOT) => {
    if (typeof input === "string" && allowed.has(input)) return ok(input as T);
    if (fallback !== undefined && typeof input === "string") return ok(fallback);
    return fail(path, `one of ${values.map((v) => `"${v}"`).join(", ")}`, input);
  };
}

/* ----------------------------------------------------------------------------
 * Modifiers
 * ------------------------------------------------------------------------- */

/** The value or null. A missing field still fails: the contract sends null, never omits. */
export function nullable<T>(decoder: Decoder<T>): Decoder<T | null> {
  return (input, path = ROOT) => (input === null ? ok(null) : decoder(input, path));
}

/**
 * A field the frontend can live without: missing or null decodes to the
 * default. Use only for fields the UI doesn't need to work.
 */
export function withDefault<T>(decoder: Decoder<T>, fallback: T): Decoder<T> {
  return (input, path = ROOT) => (input === undefined || input === null ? ok(fallback) : decoder(input, path));
}

/* ----------------------------------------------------------------------------
 * Structures
 * ------------------------------------------------------------------------- */

type Shape = Record<string, Decoder<unknown>>;
type FromShape<S extends Shape> = { [K in keyof S]: Infer<S[K]> };

const isRecord = (input: unknown): input is Record<string, unknown> =>
  typeof input === "object" && input !== null && !Array.isArray(input);

/** An object with these fields. Fields not listed are dropped, not rejected. */
export function object<S extends Shape>(shape: S): Decoder<FromShape<S>> {
  return (input, path = ROOT) => {
    if (!isRecord(input)) return fail(path, "object", input);
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(shape)) {
      const result = shape[key](input[key], `${path}.${key}`);
      if (!result.ok) return result;
      out[key] = result.value;
    }
    return ok(out as FromShape<S>);
  };
}

/**
 * An array of items. With `skipInvalid`, a bad item is dropped instead of
 * failing the whole list: one broken row shouldn't hide every other row.
 */
export function array<T>(
  item: Decoder<T>,
  options: { skipInvalid?: boolean; onSkip?: (failure: DecodeFailure) => void } = {},
): Decoder<T[]> {
  return (input, path = ROOT) => {
    if (!Array.isArray(input)) return fail(path, "array", input);
    const out: T[] = [];
    for (let i = 0; i < input.length; i++) {
      const result = item(input[i], `${path}[${i}]`);
      if (result.ok) out.push(result.value);
      else if (!options.skipInvalid) return result;
      else options.onSkip?.(result);
    }
    return ok(out);
  };
}

/**
 * Tries each decoder in turn; useful when a response is either `{ user }` or
 * the user itself. When neither fits, it reports the failure that got deeper
 * into the data, which is almost always the shape the backend meant to send.
 */
export function either<A, B>(first: Decoder<A>, second: Decoder<B>): Decoder<A | B> {
  return (input, path = ROOT) => {
    const a = first(input, path);
    if (a.ok) return a;
    const b = second(input, path);
    if (b.ok) return b;
    return b.path.length > a.path.length ? b : a;
  };
}

/** Transforms a decoded value, e.g. unwrapping `{ user }` to the user. */
export function map<A, B>(decoder: Decoder<A>, fn: (value: A) => B): Decoder<B> {
  return (input, path = ROOT) => {
    const result = decoder(input, path);
    return result.ok ? ok(fn(result.value)) : result;
  };
}

/** One line for logs: "$.wallet.availableCents: expected integer, got string". */
export const formatFailure = (f: DecodeFailure) => `${f.path}: expected ${f.expected}, got ${f.received}`;
