import Link from "next/link";
import { listHref } from "@/lib/tables/query";
import { cn } from "@/lib/utils/cn";
import type { ListQuery } from "@/types/shared";

/**
 * A list's status as underline tabs (DESIGN.md, "Tabs"): a green bar under
 * the current one, an optional count beside each. Each tab is a link, so a
 * view can be shared and the back button works. The bar scrolls sideways on
 * phones instead of widening the page.
 */
export function StatusTabs({
  pathname,
  query,
  statuses,
  counts,
  label = "Filter by status",
}: {
  pathname: string;
  query: ListQuery;
  statuses: { value: string | null; label: string }[];
  /** Keyed by status value ("" for the tab whose value is null). */
  counts?: Record<string, number | null>;
  label?: string;
}) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto border-b border-mist-200 [scrollbar-width:none]">
      {statuses.map((s) => {
        const current = query.status === s.value;
        const count = counts?.[s.value ?? ""];
        return (
          <Link
            key={s.label}
            href={listHref(pathname, query, { status: s.value })}
            aria-current={current ? "page" : undefined}
            className={cn(
              "relative inline-flex min-h-11 items-center gap-2 px-4 text-sm whitespace-nowrap transition-colors",
              current ? "font-semibold text-ink-900" : "text-ink-500 hover:text-ink-900",
            )}
          >
            {s.label}
            {typeof count === "number" && (
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold tabular", current ? "bg-navy-900 text-white" : "bg-mist-100 text-ink-500")}>
                {count.toLocaleString("en")}
              </span>
            )}
            {current && <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-green-500" />}
          </Link>
        );
      })}
    </nav>
  );
}
