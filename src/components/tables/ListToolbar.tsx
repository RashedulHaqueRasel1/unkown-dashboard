import Link from "next/link";
import { listHref, rangeText } from "@/lib/tables/query";
import { buttonClass } from "@/components/ui";
import type { ListFilter, ListQuery } from "@/types/shared";
import { SearchBar } from "./SearchBar";
import { StatusTabs } from "./StatusTabs";

/**
 * Above a list: status tabs (with counts when known), then one card with the
 * search box, the list's own filters and its sort. Everything is a link or a
 * change of address, so a filtered view can be shared and the back button
 * works (plan, section 7, rule 4).
 */
export function ListToolbar({
  pathname,
  query,
  statuses,
  sorts,
  searchLabel,
  filters = [],
  counts,
}: {
  pathname: string;
  query: ListQuery;
  statuses: { value: string | null; label: string }[];
  sorts: { value: string; label: string }[];
  /** null for a list the API can't search: the card shows its filters only. */
  searchLabel: string | null;
  filters?: ListFilter[];
  /** Tab counts, keyed by status value ("" for the tab whose value is null). */
  counts?: Record<string, number | null>;
}) {
  const showSearch = searchLabel !== null || filters.length > 0 || sorts.length > 1;
  return (
    <div className="flex flex-col gap-4">
      {statuses.length > 1 && <StatusTabs pathname={pathname} query={query} statuses={statuses} counts={counts} />}
      {showSearch && <SearchBar pathname={pathname} query={query} searchLabel={searchLabel} filters={filters} sorts={sorts} />}
    </div>
  );
}

/** Under a list: "1–25 of 312" and a link to the next page. */
export function ListFooter({ pathname, query, count, total, nextCursor }: { pathname: string; query: ListQuery; count: number; total: number | null; nextCursor: string | null }) {
  const range = rangeText(count, total, query.cursor === null);
  if (!range && !query.cursor) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-500">
      <p className="tabular">{range}</p>
      <div className="flex gap-2">
        {query.cursor && (
          <Link href={listHref(pathname, query, {})} className={buttonClass("quiet")}>
            Back to first page
          </Link>
        )}
        {nextCursor && (
          <Link href={listHref(pathname, query, { cursor: nextCursor })} className={buttonClass("secondary")}>
            Next page
          </Link>
        )}
      </div>
    </div>
  );
}
