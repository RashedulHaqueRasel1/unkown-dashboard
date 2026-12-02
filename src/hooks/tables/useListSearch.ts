"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { listHref } from "@/lib/tables/query";
import type { ListQuery } from "@/types/shared";

/**
 * The search box on a list screen. Pressing Enter puts the words in the
 * address (filters live in the URL, plan section 7), which reloads the list
 * from its first page. Sort works the same way.
 */
export function useListSearch(pathname: string, query: ListQuery) {
  const router = useRouter();
  const [q, setQ] = useState(query.q ?? "");

  function submit(e?: FormEvent) {
    e?.preventDefault();
    router.replace(listHref(pathname, query, { q: q.trim() || null }));
  }

  function clear() {
    setQ("");
    router.replace(listHref(pathname, query, { q: null }));
  }

  function sortBy(sort: string) {
    router.replace(listHref(pathname, query, { sort: sort || null }));
  }

  /** A screen's own filter (coin, network, a date); "" removes it. */
  function filterBy(key: string, value: string) {
    router.replace(listHref(pathname, query, { filters: { ...query.filters, [key]: value } }));
  }

  return { q, setQ, submit, clear, sortBy, filterBy };
}
