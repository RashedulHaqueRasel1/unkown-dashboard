"use client";

import Link from "next/link";
import { useListSearch } from "@/hooks/tables/useListSearch";
import { listHref, rangeText } from "@/lib/tables/query";
import { cn } from "@/lib/utils/cn";
import { Icon, Select, buttonClass } from "@/components/ui";
import type { ListQuery } from "@/types/shared";

/**
 * Above a list: status tabs, search and sort. Everything is a link or a
 * change of address, so a filtered view can be shared and the back button
 * works (plan, section 7, rule 4).
 */
export function ListToolbar({
  pathname,
  query,
  statuses,
  sorts,
  searchLabel,
}: {
  pathname: string;
  query: ListQuery;
  statuses: { value: string | null; label: string }[];
  sorts: { value: string; label: string }[];
  searchLabel: string;
}) {
  const search = useListSearch(pathname, query);

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Filter by status" className="-mx-1 overflow-x-auto">
        <ul className="flex gap-1 px-1">
          {statuses.map((s) => {
            const active = query.status === s.value;
            return (
              <li key={s.label}>
                <Link
                  href={listHref(pathname, query, { status: s.value })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full px-4 text-sm whitespace-nowrap transition-colors",
                    active ? "bg-pine-900 font-semibold text-white" : "text-ink-500 hover:bg-sand-100 hover:text-ink-900",
                  )}
                >
                  {s.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <form role="search" onSubmit={search.submit} className="relative flex-1">
          <label htmlFor="list-search" className="sr-only">
            {searchLabel}
          </label>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ink-400" />
          <input
            id="list-search"
            type="search"
            data-shortcut="search"
            aria-keyshortcuts="/"
            value={search.q}
            onChange={(e) => search.setQ(e.target.value)}
            placeholder={searchLabel}
            className="h-11 w-full rounded-full border border-ink-900/15 bg-surface pr-24 pl-11 text-base text-ink-900 placeholder:text-ink-400 focus:border-pine-900 focus:outline-none sm:text-sm"
          />
          <button type="submit" className="absolute top-1/2 right-1 h-9 -translate-y-1/2 rounded-full px-4 text-sm font-semibold text-ink-900 hover:bg-sand-100">
            Search
          </button>
        </form>
        {query.q && (
          <button type="button" onClick={search.clear} className={buttonClass("quiet")}>
            Clear search
          </button>
        )}
        {sorts.length > 1 && (
          <div className="sm:w-56">
            <label htmlFor="list-sort" className="label-mono text-ink-400">
              Sort
            </label>
            <Select id="list-sort" value={query.sort ?? sorts[0].value} onChange={(e) => search.sortBy(e.target.value)} className="mt-1 h-11 text-sm">
              {sorts.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>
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
