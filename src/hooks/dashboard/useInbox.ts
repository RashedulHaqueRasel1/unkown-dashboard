"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { markPauseSeen, readInboxCounts } from "@/actions/dashboard/inbox";
import { useServerAction } from "@/hooks/shared/useServerAction";
import type { InboxCounts } from "@/types/dashboard";

/** The Inbox (A113): the count beside it in the menu, and "Mark as seen". */

/** How often the menu asks how many things are waiting (08-settings-dashboard, A113). */
export const INBOX_POLL_MS = 30_000;

/** `count` is everything waiting; `counts` splits it by kind, for badges beside other menu items. */
type InboxBadge = { count: number | null; counts: InboxCounts | null; reload: () => void };

/**
 * How many things wait for an admin, asked now and every 30 seconds while
 * the tab is open, and again on `reload`. `count` is null until the first
 * answer, or when it can't be read.
 */
export function useInboxCount(enabled: boolean): InboxBadge {
  const [counts, setCounts] = useState<InboxCounts | null>(null);
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const load = async () => {
      const res = await readInboxCounts();
      if (live) setCounts(res.ok ? res.data : null);
    };
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState !== "hidden") void load();
    }, INBOX_POLL_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [enabled, asked]);
  return { count: counts?.all ?? null, counts, reload: useCallback(() => setAsked((n) => n + 1), []) };
}

/** Shares one count between the side menu and the phone menu, so the API is asked once. */
export const InboxCountContext = createContext<InboxBadge>({ count: null, counts: null, reload: () => {} });

/** The count from the nearest provider, and a way to ask again. */
export const useInboxBadge = () => useContext(InboxCountContext);

/** "Mark as seen" on a company's pause: it leaves the inbox, and the menu's count drops at once. */
export function useMarkSeen(productId: string) {
  const router = useRouter();
  const { reload } = useInboxBadge();
  const { run, pending } = useServerAction(markPauseSeen);
  const [error, setError] = useState<string | null>(null);
  return {
    mark: async () => {
      setError(null);
      const res = await run(productId);
      if (res.ok) {
        router.refresh();
        reload();
      } else setError(res.error.message);
      return res;
    },
    pending,
    error,
  };
}
