"use client";

import { useCallback, useState } from "react";
import type { ActionResult } from "@/types/shared";

/**
 * Wraps a server action so a component gets one call function and a
 * `pending` flag. Every feature hook is built on this, so components never
 * import from @/actions directly.
 */
export function useServerAction<Args extends unknown[], T>(action: (...args: Args) => Promise<ActionResult<T>>) {
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async (...args: Args): Promise<ActionResult<T>> => {
      setPending(true);
      try {
        return await action(...args);
      } finally {
        setPending(false);
      }
    },
    [action],
  );

  return { run, pending };
}
