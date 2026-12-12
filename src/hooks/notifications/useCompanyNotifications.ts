"use client";

import { useCallback, useEffect, useState } from "react";
import { markAllCompanyNotificationsRead, readCompanyNotifications } from "@/actions/notifications/company";
import type { CompanyNotifications } from "@/types/notifications";

/** How often the bell asks for new notifications while the tab shows. */
export const BELL_POLL_MS = 60_000;

/**
 * The company's bell (in-app only): loads on mount and every minute while the
 * tab shows; opening the list marks everything read.
 */
export function useCompanyNotifications(enabled: boolean) {
  const [state, setState] = useState<CompanyNotifications | null>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const res = await readCompanyNotifications();
    setFailed(!res.ok);
    if (res.ok) setState(res.data);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const tick = () => {
      if (live && document.visibilityState !== "hidden") void load();
    };
    tick();
    const timer = setInterval(tick, BELL_POLL_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [enabled, load]);

  const toggle = useCallback(async () => {
    const next = !open;
    setOpen(next);
    if (next && state && state.unreadCount > 0) {
      const res = await markAllCompanyNotificationsRead();
      if (res.ok) setState((s) => (s ? { ...s, unreadCount: 0 } : s));
    }
  }, [open, state]);

  return {
    items: state?.data ?? [],
    unread: state?.unreadCount ?? 0,
    loaded: state !== null,
    failed,
    open,
    toggle,
    close: useCallback(() => setOpen(false), []),
  };
}
