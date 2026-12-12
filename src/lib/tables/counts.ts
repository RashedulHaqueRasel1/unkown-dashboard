import type { ApiResult } from "@/actions/universal-api";
import type { ListQuery, Page } from "@/types/shared";

/**
 * The numbers on a list screen's stat tiles. Each tile asks the list's own
 * endpoint for one row with some filters set: the API answers with `total`,
 * which is all a tile needs, so the figures cover the whole list, not the page
 * on screen.
 */

/** A one-row query: the API still answers with the total. */
export const countQuery = (change: Partial<ListQuery> = {}): ListQuery => ({ status: null, q: null, sort: null, cursor: null, limit: 1, ...change });

type Read = (query: ListQuery) => Promise<ApiResult<Page<unknown>>>;

/**
 * Asks for every tile at once and answers with each total, or null for a tile
 * whose count didn't load (or whose API doesn't count), so one slow figure
 * never blanks the screen.
 *
 *   const n = await countTotals(getDeposits, { all: {}, stuck: { status: "stuck" } });
 *   n.stuck // 3, or null
 */
export async function countTotals<K extends string>(read: Read, asks: Record<K, Partial<ListQuery>>): Promise<Record<K, number | null>> {
  const keys = Object.keys(asks) as K[];
  const results = await Promise.all(keys.map((key) => read(countQuery(asks[key])).catch(() => null)));
  return Object.fromEntries(keys.map((key, i) => {
    const res = results[i];
    return [key, res?.ok ? res.data.total : null];
  })) as Record<K, number | null>;
}
