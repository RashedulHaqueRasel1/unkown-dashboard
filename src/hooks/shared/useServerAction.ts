"use client";

import { useCallback, useState } from "react";
import { isStalePage, reloadOnce, thrownError } from "@/lib/api/thrown";
import type { ActionResult } from "@/types/shared";

/** How long the "reloading" message shows before the page reloads. */
export const STALE_RELOAD_DELAY_MS = 1_500;

/**
 * Wraps a server action so a component gets one call function and a
 * `pending` flag. Every feature hook is built on this, so components never
 * import from @/actions directly.
 *
 * An action that throws (the page is out of date with the server, the
 * network dropped) never crashes the screen: it answers like any failed
 * action, and an out-of-date page reloads itself once.
 */
export function useServerAction<Args extends unknown[], T>(action: (...args: Args) => Promise<ActionResult<T>>) {
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async (...args: Args): Promise<ActionResult<T>> => {
      setPending(true);
      try {
        return await action(...args);
      } catch (e) {
        if (process.env.NODE_ENV === "development") console.error(e);
        if (isStalePage(e)) window.setTimeout(() => reloadOnce(), STALE_RELOAD_DELAY_MS);
        return { ok: false, error: thrownError(e) };
      } finally {
        setPending(false);
      }
    },
    [action],
  );

  return { run, pending };
}
