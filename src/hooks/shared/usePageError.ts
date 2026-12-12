"use client";

import { useEffect, useTransition } from "react";
import { isStalePage, reloadOnce } from "@/lib/api/thrown";

const RETRY_KEY = "page-error-retried-at";
/** A second failure this soon after a quiet retry means retrying won't help: load the page again instead. */
export const QUIET_RETRY_GAP_MS = 10_000;

/** Retries quietly once; reloads if it failed again right after. Storage off: straight to the (rate-limited) reload. */
function recover(now: number, retry: () => void, reload?: () => void) {
  try {
    const last = Number(window.sessionStorage.getItem(RETRY_KEY));
    if (!last || now - last >= QUIET_RETRY_GAP_MS) {
      window.sessionStorage.setItem(RETRY_KEY, String(now));
      retry();
      return;
    }
  } catch {
    // fall through to the reload
  }
  reloadOnce(now, reload);
}

/**
 * For the error pages (app/error.tsx, app/global-error.tsx). When React
 * couldn't read the server's answer (a dev rebuild, a new build, a broken
 * stream), nothing is shown: the screen asks the server again quietly, and
 * loads the page again if that fails too. Anything else shows "Try again".
 */
export function usePageError(error: unknown, retry: () => void, reload?: () => void) {
  const recovering = isStalePage(error);
  const [retrying, startTransition] = useTransition();

  useEffect(() => {
    if (process.env.NODE_ENV === "development") console.error(error);
    if (recovering) recover(Date.now(), () => startTransition(() => retry()), reload);
  }, [error, recovering, retry, reload]);

  return { recovering, retrying, retry: () => startTransition(() => retry()) };
}
