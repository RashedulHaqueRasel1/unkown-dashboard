import { isCalendarDate } from "@/lib/api/decode";
import { apiSearch, type FilterRule } from "@/lib/tables/query";
import { ASSETS, DEPOSIT_TABS, NETWORKS, WITHDRAWAL_TABS, networkName } from "@/lib/money/labels";
import type { ListFilter, ListQuery } from "@/types/shared";

/**
 * The address filters on Deposits and Withdrawals (plan F12: status, coin,
 * network, dates), and how they become the API's query (A83, A87).
 */

export const MONEY_FILTERS: Record<string, FilterRule> = {
  asset: ASSETS,
  network: NETWORKS,
  from: isCalendarDate,
  to: isCalendarDate,
};

/** The same filters, as the controls above each list. */
export const MONEY_LIST_FILTERS: ListFilter[] = [
  { key: "asset", label: "Coin", type: "select", options: ASSETS.map((a) => ({ value: a, label: a })) },
  { key: "network", label: "Network", type: "select", options: NETWORKS.map((n) => ({ value: n, label: networkName(n) })) },
  { key: "from", label: "From", type: "date" },
  { key: "to", label: "To", type: "date" },
];

const tabValues = (tabs: { value: string | null }[]) => tabs.flatMap((t) => (t.value ? [t.value] : []));

export const DEPOSIT_QUERY = { statuses: tabValues(DEPOSIT_TABS), sorts: [] as string[], filters: MONEY_FILTERS };
export const WITHDRAWAL_QUERY = { statuses: tabValues(WITHDRAWAL_TABS), sorts: [] as string[], filters: MONEY_FILTERS };

/**
 * The API's query. The page's `status` is the staff status (`adminStatus`,
 * `reviewStatus`); "stuck" is A83's `stuck=true`, and "all" sends none.
 * Withdrawals show the waiting ones when no tab is chosen. Dates are whole
 * UTC days: `from` at its start, `to` at its end.
 */
export function moneySearch(query: ListQuery, statusParam: "adminStatus" | "reviewStatus"): string {
  const { from, to, ...rest } = query.filters ?? {};
  const params = new URLSearchParams(apiSearch({ ...query, status: null, filters: rest }));
  const status = query.status ?? (statusParam === "reviewStatus" ? "awaiting_review" : null);
  if (status === "stuck") params.set("stuck", "true");
  else if (status && status !== "all") params.set(statusParam, status);
  if (from) params.set("from", `${from}T00:00:00Z`);
  if (to) params.set("to", `${to}T23:59:59Z`);
  return params.toString();
}

/** One investor's deposits or withdrawals (every status), for their Wallet tab: at most `limit`. */
export function investorMoneySearch(investorId: string, limit: number): string {
  return new URLSearchParams({ investorId, limit: String(limit) }).toString();
}
