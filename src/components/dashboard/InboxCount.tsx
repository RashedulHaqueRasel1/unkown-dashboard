"use client";

import type { ReactNode } from "react";
import { InboxCountContext, useInboxBadge, useInboxCount } from "@/hooks/dashboard/useInbox";
import type { InboxCounts } from "@/types/dashboard";

/**
 * The number beside "Inbox" in the menu (plan section 4): asked once for the
 * side menu and the phone menu together, every 30 seconds.
 */
export function InboxCountProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const badge = useInboxCount(enabled);
  return <InboxCountContext value={badge}>{children}</InboxCountContext>;
}

/** Everything waiting, or with `kind` one kind of it ("kyc" beside Identity checks). */
export function InboxCount({ kind }: { kind?: keyof InboxCounts } = {}) {
  const { count: all, counts } = useInboxBadge();
  const count = kind ? (counts?.[kind] ?? null) : all;
  if (!count) return null;
  return (
    <span className="ml-auto inline-flex min-w-6 items-center justify-center rounded-full bg-green-500 px-1.5 text-navy-950 text-xs font-bold tabular">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> waiting</span>
    </span>
  );
}
