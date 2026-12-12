import type { ListQuery, Page } from "@/types/shared";

/**
 * Filters for list screens live in the address (plan, section 7, rule 4), so
 * a filtered view can be sent as a link. These turn `?status=&q=&sort=&cursor=`
 * into a ListQuery, accepting only the values a screen allows, and back.
 */

export const PAGE_SIZES = [25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 25;

type Params = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Checks a screen's own filter value: a list of allowed values, or a test. */
export type FilterRule = readonly string[] | ((value: string) => boolean);

export function parseListQuery(
  params: Params,
  allowed: { statuses: readonly string[]; sorts: readonly string[]; filters?: Record<string, FilterRule> },
): ListQuery {
  const status = first(params.status);
  const sort = first(params.sort);
  const q = first(params.q)?.trim().slice(0, 200);
  const cursor = first(params.cursor)?.slice(0, 500);
  const limit = Number(first(params.limit));
  const query: ListQuery = {
    status: status && allowed.statuses.includes(status) ? status : null,
    q: q || null,
    sort: sort && allowed.sorts.includes(sort) ? sort : null,
    cursor: cursor || null,
    limit: (PAGE_SIZES as readonly number[]).includes(limit) ? limit : DEFAULT_PAGE_SIZE,
  };
  if (!allowed.filters) return query;
  const filters: Record<string, string> = {};
  for (const [key, rule] of Object.entries(allowed.filters)) {
    const value = first(params[key])?.trim().slice(0, 100);
    if (value && (typeof rule === "function" ? rule(value) : rule.includes(value))) filters[key] = value;
  }
  return { ...query, filters };
}

const setFilters = (params: URLSearchParams, filters: Record<string, string> | undefined) => {
  for (const [key, value] of Object.entries(filters ?? {})) if (value) params.set(key, value);
};

/** The API's query string for a list (rule S13). Empty values are left out. */
export function apiSearch(query: ListQuery): string {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.q) params.set("q", query.q);
  if (query.sort) params.set("sort", query.sort);
  setFilters(params, query.filters);
  if (query.cursor) params.set("cursor", query.cursor);
  params.set("limit", String(query.limit));
  return params.toString();
}

/**
 * A link to the same list with some filters changed. Changing anything but the
 * cursor starts again from the first page. `status: null` means "All"; a
 * screen filter set to "" is left out.
 * The page size is left out at its default, to keep links short.
 */
export function listHref(pathname: string, current: ListQuery, change: Partial<ListQuery>): string {
  const next = { ...current, cursor: null, ...change };
  const params = new URLSearchParams();
  if (next.status) params.set("status", next.status);
  if (next.q) params.set("q", next.q);
  if (next.sort) params.set("sort", next.sort);
  setFilters(params, next.filters);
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

export type PageInfo = {
  /** "26–50" */
  range: string;
  /** The whole list's size, when the API says. */
  of: number | null;
  current: number | null;
  pages: number | null;
  /** The previous page's cursor; "first" for the first page; null on the first page. */
  previous: string | "first" | null;
};

/**
 * What a list's footer says about where it is. Lists that page by position
 * (the admin tables) send their offset and the previous page's cursor; for
 * others only the first page's numbers are known.
 */
export function pageInfo<T>(page: Page<T>, query: Pick<ListQuery, "cursor" | "limit">): PageInfo | null {
  const count = page.data.length;
  const offset = page.offset ?? (query.cursor === null ? 0 : null);
  if (count === 0 && offset === 0) return null;
  const previous = offset === 0 ? null : offset !== null && offset <= query.limit ? "first" : (page.prevCursor ?? (query.cursor === null ? null : "first"));
  if (offset === null) return { range: `${count} shown`, of: page.total, current: null, pages: null, previous };
  return {
    range: count ? `${offset + 1}–${offset + count}` : "0",
    of: page.total,
    current: Math.floor(offset / query.limit) + 1,
    pages: page.total === null ? null : Math.max(1, Math.ceil(page.total / query.limit)),
    previous,
  };
}
