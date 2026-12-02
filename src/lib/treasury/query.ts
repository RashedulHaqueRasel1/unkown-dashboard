import { isCalendarDate } from "@/lib/api/decode";
import { apiSearch, type FilterRule } from "@/lib/tables/query";
import { LEDGER_ACCOUNTS, LEDGER_TYPES, accountLabel, ledgerType } from "@/lib/treasury/labels";
import { isToken } from "@/lib/utils/validation";
import type { ListFilter, ListQuery } from "@/types/shared";

/** The ledger's filters on Treasury (A116), kept in the address like every list. */

export const LEDGER_FILTERS: Record<string, FilterRule> = {
  account: LEDGER_ACCOUNTS,
  type: LEDGER_TYPES,
  companyId: isToken,
  productId: isToken,
  from: isCalendarDate,
  to: isCalendarDate,
};

export const LEDGER_LIST_FILTERS: ListFilter[] = [
  { key: "account", label: "Account", type: "select", options: LEDGER_ACCOUNTS.map((a) => ({ value: a, label: accountLabel(a) })) },
  { key: "type", label: "Type", type: "select", options: LEDGER_TYPES.map((t) => ({ value: t, label: ledgerType(t) })) },
  { key: "from", label: "From", type: "date" },
  { key: "to", label: "To", type: "date" },
];

export const LEDGER_QUERY = { statuses: [] as string[], sorts: [] as string[], filters: LEDGER_FILTERS };

/** A116's query, newest first. Dates are whole UTC days. */
export function ledgerSearch(query: ListQuery): string {
  const { from, to, ...rest } = query.filters ?? {};
  const params = new URLSearchParams(apiSearch({ ...query, status: null, q: null, sort: null, filters: rest }));
  if (from) params.set("from", `${from}T00:00:00Z`);
  if (to) params.set("to", `${to}T23:59:59Z`);
  return params.toString();
}
