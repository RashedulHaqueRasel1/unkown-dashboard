import type { ListQuery } from "@/types/shared";

/**
 * Filters for list screens live in the address (plan, section 7, rule 4), so
 * a filtered view can be sent as a link. These turn `?status=&q=&sort=&cursor=`
 * into a ListQuery, accepting only the values a screen allows, and back.
 */

export const PAGE_SIZES = [25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 25;

type Params = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export function parseListQuery(params: Params, allowed: { statuses: readonly string[]; sorts: readonly string[] }): ListQuery {
  const status = first(params.status);
  const sort = first(params.sort);
  const q = first(params.q)?.trim().slice(0, 200);
  const cursor = first(params.cursor)?.slice(0, 500);
  const limit = Number(first(params.limit));
  return {
    status: status && allowed.statuses.includes(status) ? status : null,
    q: q || null,
    sort: sort && allowed.sorts.includes(sort) ? sort : null,
    cursor: cursor || null,
    limit: (PAGE_SIZES as readonly number[]).includes(limit) ? limit : DEFAULT_PAGE_SIZE,
  };
}

/** The API's query string for a list (rule S13). Empty values are left out. */
export function apiSearch(query: ListQuery): string {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.q) params.set("q", query.q);
  if (query.sort) params.set("sort", query.sort);
  if (query.cursor) params.set("cursor", query.cursor);
  params.set("limit", String(query.limit));
  return params.toString();
}

/**
 * A link to the same list with some filters changed. Changing anything but the
 * cursor starts again from the first page. `status: null` means "All".
 * The page size is left out at its default, to keep links short.
 */
export function listHref(pathname: string, current: ListQuery, change: Partial<ListQuery>): string {
  const next = { ...current, cursor: null, ...change };
  const params = new URLSearchParams();
  if (next.status) params.set("status", next.status);
  if (next.q) params.set("q", next.q);
  if (next.sort) params.set("sort", next.sort);
  if (next.cursor) params.set("cursor", next.cursor);
  if (next.limit !== DEFAULT_PAGE_SIZE) params.set("limit", String(next.limit));
  const search = params.toString();
  return search ? `${pathname}?${search}` : pathname;
}

/** "1–25 of 312", "1–3", or null for an empty list. Without a cursor history only the first index is known. */
export function rangeText(count: number, total: number | null, onFirstPage: boolean): string | null {
  if (count === 0) return null;
  if (!onFirstPage) return total === null ? `${count} shown` : `${count} shown of ${total}`;
  return total === null ? `1–${count}` : `1–${count} of ${total}`;
}
