import { isCalendarDate } from "@/lib/api/decode";
import { apiSearch, listHref, type FilterRule } from "@/lib/tables/query";
import { isToken } from "@/lib/utils/validation";
import type { ListFilter, ListQuery } from "@/types/shared";

/**
 * The audit log's filters (flow F17: who, what, which thing, dates), kept in
 * the address, and how they become A14's or A15's query. An actor, company,
 * thing or acting-for filter comes from a link on that thing's page.
 */

export const ACTOR_KINDS = [
  { value: "admin", label: "Admins" },
  { value: "company_user", label: "Company people" },
  { value: "investor", label: "Investors" },
  { value: "system", label: "System" },
];

/** The first part of an action (`campaign.pause` is under "campaign"): A14 matches it as a prefix. */
export const AUDIT_AREAS = [
  { value: "auth", label: "Sign-in" },
  { value: "admin", label: "Admins" },
  { value: "application", label: "Applications" },
  { value: "company", label: "Companies" },
  { value: "product", label: "Products" },
  { value: "campaign", label: "Campaigns" },
  { value: "sales", label: "Sales data" },
  { value: "content", label: "Updates and questions" },
  { value: "investor", label: "Investors" },
  { value: "investor_team", label: "Investor teams" },
  { value: "kyc", label: "Identity checks" },
  { value: "deposit", label: "Deposits" },
  { value: "withdrawal", label: "Withdrawals" },
  { value: "investment", label: "Investments" },
  { value: "payout", label: "Payouts" },
  { value: "treasury", label: "Treasury" },
  { value: "settings", label: "Settings" },
  { value: "emergency", label: "Emergency" },
  { value: "message", label: "Messages" },
  { value: "export", label: "Exports" },
];

export const ENTITY_TYPES = [
  { value: "company", label: "Company" },
  { value: "application", label: "Application" },
  { value: "product", label: "Product" },
  { value: "investor", label: "Investor" },
  { value: "investment", label: "Investment" },
  { value: "deposit", label: "Deposit" },
  { value: "withdrawal", label: "Withdrawal" },
  { value: "staff", label: "Staff account" },
  { value: "settings", label: "Settings" },
];

const values = (options: { value: string }[]) => options.map((o) => o.value);

export const AUDIT_FILTERS: Record<string, FilterRule> = {
  actorKind: values(ACTOR_KINDS),
  area: values(AUDIT_AREAS),
  entityType: values(ENTITY_TYPES),
  actorId: isToken,
  onBehalfOfId: isToken,
  companyId: isToken,
  entityId: isToken,
  from: isCalendarDate,
  to: isCalendarDate,
};

export const AUDIT_QUERY = { statuses: [] as string[], sorts: [] as string[], filters: AUDIT_FILTERS };

const select = (key: string, label: string, options: { value: string; label: string }[]): ListFilter => ({ key, label, type: "select", options });

/** The controls on Audit log (admin). */
export const AUDIT_LIST_FILTERS: ListFilter[] = [
  select("actorKind", "Who", ACTOR_KINDS),
  select("area", "What", AUDIT_AREAS),
  select("entityType", "Thing", ENTITY_TYPES),
  { key: "from", label: "From", type: "date" },
  { key: "to", label: "To", type: "date" },
];

const COMPANY_AREAS = ["company", "product", "campaign", "sales", "content"];

/** The controls on a company's Activity: only admins and its own people change its data. */
export const COMPANY_AUDIT_LIST_FILTERS: ListFilter[] = [
  select("actorKind", "Who", ACTOR_KINDS.filter((k) => k.value === "admin" || k.value === "company_user")),
  select("area", "What", AUDIT_AREAS.filter((a) => COMPANY_AREAS.includes(a.value))),
  { key: "from", label: "From", type: "date" },
  { key: "to", label: "To", type: "date" },
];

/** A14's or A15's query. The area is sent as an action prefix; dates are whole UTC days. */
export function auditSearch(query: ListQuery): string {
  const { area, from, to, ...rest } = query.filters ?? {};
  const params = new URLSearchParams(apiSearch({ ...query, filters: rest }));
  if (area) params.set("action", `${area}.`);
  if (from) params.set("from", `${from}T00:00:00Z`);
  if (to) params.set("to", `${to}T23:59:59Z`);
  return params.toString();
}

/** The same query as a CSV export (rule S14): every page, so no cursor or page size. */
export function auditExportSearch(query: ListQuery): string {
  const params = new URLSearchParams(auditSearch({ ...query, cursor: null }));
  params.delete("limit");
  params.set("format", "csv");
  return params.toString();
}

/** The download link for what the list shows now. */
export const auditExportHref = (pathname: string, query: ListQuery) => listHref(`${pathname}/export`, query, { cursor: null });

/** What a list opened from a link is limited to, for its header. */
export function auditScope(filters: Record<string, string> | undefined): string | null {
  const parts = [
    filters?.entityId && "one thing",
    filters?.actorId && "one person",
    filters?.onBehalfOfId && "work done for one company or investor",
    filters?.companyId && "one company",
  ].filter(Boolean);
  return parts.length ? `Showing ${parts.join(", ")}.` : null;
}
