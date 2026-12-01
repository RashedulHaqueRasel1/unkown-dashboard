import type { ActingAs } from "@/types/companies";

/**
 * The "acting as a company" cookie (flow F10): the company's id and name, so
 * the bar can say "Acting as Dhaka Tea Co" without an extra call. No
 * next/headers here, so the proxy and universalApi can both use it.
 */

/** Acting ends after 30 minutes without a request; the proxy pushes this back on every request. */
export const ACT_AS_IDLE_SECONDS = 30 * 60;

export const serializeActingAs = (acting: ActingAs) => JSON.stringify({ id: acting.id, name: acting.name });

/** The cookie's value as `{ id, name }`, or null when it is missing or not ours. */
export function parseActingAs(value: string | undefined | null): ActingAs | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { id, name } = parsed as Record<string, unknown>;
    if (typeof id !== "string" || !id || id.length > 100 || typeof name !== "string" || !name) return null;
    return { id, name };
  } catch {
    return null;
  }
}
