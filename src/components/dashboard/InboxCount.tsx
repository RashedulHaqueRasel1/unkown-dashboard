"use client";

import type { ReactNode } from "react";
import { InboxCountContext, useInboxBadge, useInboxCount } from "@/hooks/dashboard/useInbox";

/**
 * The number beside "Inbox" in the menu (plan section 4): asked once for the
 * side menu and the phone menu together, every 30 seconds.
 */
export function InboxCountProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const badge = useInboxCount(enabled);
  return <InboxCountContext value={badge}>{children}</InboxCountContext>;
}

export function InboxCount() {
  const { count } = useInboxBadge();
  if (!count) return null;
  return (
    <span className="ml-auto inline-flex min-w-6 items-center justify-center rounded-full bg-pine-900 px-1.5 text-xs font-semibold text-white tabular">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> waiting</span>
    </span>
  );
}
