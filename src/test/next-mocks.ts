/**
 * Doubles for the slices of Next.js the app uses. Wire them up with
 * jest.mock in the test file, e.g.:
 *
 *   const store = createCookieStore();
 *   jest.mock("next/headers", () => ({ cookies: async () => store, headers: async () => new Headers() }));
 */

/**
 * In-memory cookie store matching the slice of `next/headers` the app uses.
 * `cookies()` is async in this Next version, so callers await it.
 */
export function createCookieStore(initial: Record<string, string> = {}) {
  const jar = new Map<string, string>(Object.entries(initial));
  const setCalls: Array<{ name: string; value: string; options?: unknown }> = [];

  return {
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string, options?: unknown) => {
      jar.set(name, value);
      setCalls.push({ name, value, options });
    },
    delete: (name: string) => jar.delete(name),
    has: (name: string) => jar.has(name),
    /** Empties the jar and the call log between tests. */
    reset(next: Record<string, string> = {}) {
      jar.clear();
      setCalls.length = 0;
      for (const [k, v] of Object.entries(next)) jar.set(k, v);
    },
    /** Test-only view of what was written, including cookie options. */
    __setCalls: setCalls,
    __jar: jar,
  };
}

export type CookieStore = ReturnType<typeof createCookieStore>;
