import { isCalendarDate } from "@/lib/api/decode";
import { INVESTMENT_TABS } from "@/lib/investments/labels";
import { apiSearch, type FilterRule } from "@/lib/tables/query";
import { isToken } from "@/lib/utils/validation";
import type { ListFilter, ListQuery } from "@/types/shared";

/**
 * The address filters on Investments (plan F14: status, plan, product,
 * investor, dates), and how they become A97's query. Product, company and
 * investor come from links on their own pages; they have no control here.
 */

export const INVESTMENT_FILTERS: Record<string, FilterRule> = {
  plan: ["high_risk", "low_risk"],
  productId: isToken,
  companyId: isToken,
  investorId: isToken,
  from: isCalendarDate,
  to: isCalendarDate,
};

export const INVESTMENT_LIST_FILTERS: ListFilter[] = [
  {
    key: "plan",
    label: "Plan",
    type: "select",
    options: [
      { value: "high_risk", label: "High risk" },
      { value: "low_risk", label: "Low risk" },
    ],
  },
  { key: "from", label: "From", type: "date" },
  { key: "to", label: "To", type: "date" },
];

export const INVESTMENT_QUERY = { statuses: INVESTMENT_TABS.flatMap((t) => (t.value ? [t.value] : [])), sorts: [] as string[], filters: INVESTMENT_FILTERS };

/** A97's query. Dates are whole UTC days, as on Deposits and Withdrawals. */
export function investmentSearch(query: ListQuery): string {
  const { from, to, ...rest } = query.filters ?? {};
  const params = new URLSearchParams(apiSearch({ ...query, filters: rest }));
  if (from) params.set("from", `${from}T00:00:00Z`);
  if (to) params.set("to", `${to}T23:59:59Z`);
  return params.toString();
}

/** One investor's investments, newest first, for their Investments tab: at most `limit`. */
export const investorInvestmentSearch = (investorId: string, limit: number) => new URLSearchParams({ investorId, limit: String(limit) }).toString();

/** Who and what a filtered list is limited to, for its header ("Filtered to one investor"). */
export function scopeText(filters: Record<string, string> | undefined): string | null {
  const parts = [filters?.investorId && "one investor", filters?.productId && "one product", filters?.companyId && "one company"].filter(Boolean);
  return parts.length ? `Showing ${parts.join(", ")}.` : null;
}
