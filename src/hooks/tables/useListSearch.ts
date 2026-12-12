"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { listHref } from "@/lib/tables/query";
import type { ListQuery } from "@/types/shared";

/** How long the search box waits after the last key before asking the API. */
export const SEARCH_DELAY_MS = 300;

/**
 * The search box and filters on a list screen. Every change goes in the
 * address (filters live in the URL, plan section 7), which reloads the list
 * from its first page on the server, where the API does the searching.
 * Typing searches on its own after a short pause (`type`); Enter searches at
 * once. `pending` is true while the new page is on its way.
 */
export function useListSearch(pathname: string, query: ListQuery) {
  const router = useRouter();
  const [q, setQ] = useState(query.q ?? "");
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const go = (change: Partial<ListQuery>) => {
    if (timer.current) clearTimeout(timer.current);
    startTransition(() => router.replace(listHref(pathname, query, change), { scroll: false }));
  };

  function submit(e?: FormEvent) {
    e?.preventDefault();
    go({ q: q.trim() || null });
  }

  /** Types into the box; the search runs once typing pauses. */
  function type(value: string) {
    setQ(value);
    if (timer.current) clearTimeout(timer.current);
    const next = value.trim() || null;
    if (next === query.q) return;
    timer.current = setTimeout(() => go({ q: next }), SEARCH_DELAY_MS);
  }

  function clear() {
    setQ("");
    go({ q: null });
  }

  function sortBy(sort: string) {
    go({ sort: sort || null });
  }

  /** A screen's own filter (coin, network, a date); "" removes it. */
  function filterBy(key: string, value: string) {
    go({ filters: { ...query.filters, [key]: value } });
  }

  /** Back to the plain list: no search, no filters, same tab. */
  function reset() {
    setQ("");
    go({ q: null, filters: {}, sort: null });
  }

  function pageSize(limit: number) {
    go({ limit });
  }

  return { q, setQ, type, submit, clear, sortBy, filterBy, reset, pageSize, pending };
}
