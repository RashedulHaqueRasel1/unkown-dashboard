"use client";

import { useHydrated } from "@/hooks/ui/useUi";
import { formatLocalWithUtc, formatUtc } from "@/lib/utils/format";

/**
 * A moment in the admin's own time zone with UTC beside it, "1 Dec 2026,
 * 9:17 pm (15:17 UTC)" (plan, section 8). The server doesn't know the time
 * zone, so the first paint shows UTC and the browser fills in local time.
 */
export function LocalTime({ iso }: { iso: string }) {
  const hydrated = useHydrated();
  return (
    <time dateTime={iso} className="tabular">
      {hydrated ? formatLocalWithUtc(iso) : formatUtc(iso)}
    </time>
  );
}
