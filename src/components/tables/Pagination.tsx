"use client";

import Link from "next/link";
import { useListSearch } from "@/hooks/tables/useListSearch";
import { PAGE_SIZES, listHref, pageInfo } from "@/lib/tables/query";
import { cn } from "@/lib/utils/cn";
import { Icon, Select } from "@/components/ui";
import type { ListQuery, Page } from "@/types/shared";

/**
 * Under a list: "26–50 of 312 · Page 2 of 13", rows per page, and Previous
 * and Next. Each page comes from the API, so the numbers are the whole list.
 */
export function Pagination<T>({ pathname, query, page }: { pathname: string; query: ListQuery; page: Page<T> }) {
  const search = useListSearch(pathname, query);
  const info = pageInfo(page, query);
  if (!info) return null;
  const step = (cursor: string | null, label: string, icon: "left" | "right", enabled: boolean) =>
    enabled ? (
      <Link
        href={listHref(pathname, query, { cursor })}
        scroll={false}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-mist-300 bg-white px-3.5 text-sm font-semibold text-ink-900 transition-colors hover:border-navy-900"
      >
        {icon === "left" && <Icon name="chevronRight" className="size-4 rotate-180" />}
        {label}
        {icon === "right" && <Icon name="chevronRight" className="size-4" />}
      </Link>
    ) : (
      <span aria-disabled="true" className="inline-flex min-h-10 cursor-not-allowed items-center gap-1.5 rounded-xl border border-mist-200 px-3.5 text-sm font-semibold text-ink-400">
        {icon === "left" && <Icon name="chevronRight" className="size-4 rotate-180" />}
        {label}
        {icon === "right" && <Icon name="chevronRight" className="size-4" />}
      </span>
    );

  return (
    <nav aria-label="Pages" className="flex flex-col gap-3 text-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between">
      <p className="tabular">
        <span className="font-semibold text-ink-900">{info.range}</span>
        {info.of !== null && <> of {info.of.toLocaleString("en")}</>}
        {info.pages !== null && info.pages > 1 && (
          <span className="ml-2 text-ink-400">
            · Page {info.current} of {info.pages}
          </span>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">
          <span className="text-ink-500">Rows</span>
          <Select value={String(query.limit)} onChange={(e) => search.pageSize(Number(e.target.value))} className={cn("h-10 w-20 text-sm")}>
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </label>
        {step(info.previous === "first" ? null : info.previous, "Previous", "left", info.previous !== null)}
        {step(page.nextCursor, "Next", "right", page.nextCursor !== null)}
      </div>
    </nav>
  );
}
