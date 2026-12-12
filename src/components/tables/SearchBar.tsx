"use client";

import { useListSearch } from "@/hooks/tables/useListSearch";
import { cn } from "@/lib/utils/cn";
import { Icon, Select, TextInput } from "@/components/ui";
import type { ListFilter, ListQuery } from "@/types/shared";

/**
 * A list's search box with its filters and sort in one card. Typing searches
 * on its own after a short pause; the API does the searching, so it covers
 * every page, not just the one on screen. Every choice goes in the address.
 * A filter is a choice (status, coin, country) or a day ("From", "To").
 */
export function SearchBar({
  pathname,
  query,
  searchLabel,
  filters = [],
  sorts = [],
}: {
  pathname: string;
  query: ListQuery;
  /** The box's placeholder and label; null for a list the API can't search (filters only). */
  searchLabel: string | null;
  filters?: ListFilter[];
  sorts?: { value: string; label: string }[];
}) {
  const search = useListSearch(pathname, query);
  const active = Object.values(query.filters ?? {}).filter(Boolean).length + (query.q ? 1 : 0);
  const hasControls = filters.length > 0 || sorts.length > 1;
  // With more than two controls the search box gets its own row, so it never shrinks to a sliver.
  const stacked = filters.length + (sorts.length > 1 ? 1 : 0) > 2;

  return (
    <div className={cn("card flex flex-col gap-3 p-3 sm:p-4", !stacked && "lg:flex-row lg:items-center")}>
      {searchLabel !== null && (
        <form role="search" onSubmit={search.submit} className="relative min-w-0 flex-1">
          <label htmlFor="list-search" className="sr-only">
            {searchLabel}
          </label>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-400" />
          <input
            id="list-search"
            type="search"
            autoComplete="off"
            data-shortcut="search"
            aria-keyshortcuts="/"
            value={search.q}
            onChange={(e) => search.type(e.target.value)}
            placeholder={searchLabel}
            className="h-11 w-full rounded-xl border border-mist-300 bg-mist-50 pr-10 pl-10 text-base text-ink-900 transition-colors placeholder:text-ink-400 focus:border-navy-900 focus:bg-white focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          <span className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center">
            {search.pending ? (
              <span role="status" aria-label="Searching" className="m-1.5 size-4 animate-spin rounded-full border-2 border-mist-300 border-t-navy-900 motion-reduce:animate-none" />
            ) : search.q ? (
              <button type="button" onClick={search.clear} aria-label="Clear search" className="flex size-8 items-center justify-center rounded-lg text-ink-400 hover:bg-mist-100 hover:text-ink-900">
                <Icon name="x" className="size-4" />
              </button>
            ) : (
              <kbd aria-hidden="true" className="mr-1.5 hidden rounded-md border border-mist-300 bg-white px-1.5 text-[11px] font-semibold text-ink-400 sm:inline">
                /
              </kbd>
            )}
          </span>
        </form>
      )}

      {searchLabel === null && (
        <p className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-ink-700">
          <Icon name="search" className="size-[18px] text-ink-400" />
          Filters
          {search.pending && <span role="status" aria-label="Loading" className="size-4 animate-spin rounded-full border-2 border-mist-300 border-t-navy-900 motion-reduce:animate-none" />}
        </p>
      )}

      {hasControls && (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {filters.map((f) => {
            const value = query.filters?.[f.key] ?? "";
            const on = value ? "border-navy-900 bg-navy-50 font-semibold" : "";
            return (
              <label key={f.key} className="min-w-0 sm:w-44">
                <span className="sr-only">{f.label}</span>
                {f.type === "select" ? (
                  <Select value={value} onChange={(e) => search.filterBy(f.key, e.target.value)} className={cn("h-11 text-sm", on)}>
                    <option value="">{`All ${f.label.toLowerCase()}`}</option>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <span className="relative block">
                    <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[11px] font-semibold tracking-wide text-ink-400 uppercase">
                      {f.label}
                    </span>
                    <TextInput type="date" value={value} title={f.label} onChange={(e) => search.filterBy(f.key, e.target.value)} className={cn("h-11 pl-14 text-sm", on)} />
                  </span>
                )}
              </label>
            );
          })}
          {sorts.length > 1 && (
            <label className="min-w-0 sm:w-48">
              <span className="sr-only">Sort</span>
              <Select value={query.sort ?? sorts[0].value} onChange={(e) => search.sortBy(e.target.value)} className="h-11 text-sm">
                {sorts.map((s) => (
                  <option key={s.value} value={s.value}>
                    {`Sort: ${s.label}`}
                  </option>
                ))}
              </Select>
            </label>
          )}
          {active > 0 && (
            <button
              type="button"
              onClick={search.reset}
              className="col-span-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-ink-700 hover:bg-mist-100 hover:text-ink-900 sm:col-span-1"
            >
              <Icon name="x" className="size-4" />
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
}
