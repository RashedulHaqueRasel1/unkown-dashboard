"use client";

import { useListSearch } from "@/hooks/tables/useListSearch";
import { Select, TextInput } from "@/components/ui";
import type { ListFilter, ListQuery } from "@/types/shared";

/**
 * A list's own filters beside the status tabs: a choice (coin, network) or
 * a day. Each change goes in the address, so the view can be shared.
 */
export function ListFilters({ pathname, query, filters }: { pathname: string; query: ListQuery; filters: ListFilter[] }) {
  const search = useListSearch(pathname, query);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {filters.map((f) => {
        const id = `filter-${f.key}`;
        const value = query.filters?.[f.key] ?? "";
        return (
          <div key={f.key}>
            <label htmlFor={id} className="label-mono text-ink-400">
              {f.label}
            </label>
            {f.type === "select" ? (
              <Select id={id} value={value} onChange={(e) => search.filterBy(f.key, e.target.value)} className="mt-1 h-11 text-sm">
                <option value="">All</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            ) : (
              <TextInput id={id} type="date" value={value} onChange={(e) => search.filterBy(f.key, e.target.value)} className="mt-1 h-11 text-sm" />
            )}
          </div>
        );
      })}
    </div>
  );
}
