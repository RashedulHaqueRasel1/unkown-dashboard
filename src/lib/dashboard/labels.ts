import type { BadgeTone } from "@/components/ui";
import type { InboxItem, InboxLevel, InboxType, ToDo, WaitingCounts } from "@/types/dashboard";

/** How the Dashboards and the Inbox read, and where each line leads (plan section 6). */

/** "Waiting for you", in the order the inbox sorts: a company's own pause first. */
export const WAITING: { key: keyof WaitingCounts; type: InboxType; one: string; many: string }[] = [
  { key: "companyPauses", type: "company_pause", one: "paused by a company", many: "paused by companies" },
  { key: "applications", type: "application", one: "company application", many: "company applications" },
  { key: "productReviews", type: "product_review", one: "product review", many: "product reviews" },
  { key: "requests", type: "request", one: "campaign request", many: "campaign requests" },
  { key: "kyc", type: "kyc", one: "identity check", many: "identity checks" },
  { key: "withdrawals", type: "withdrawal", one: "withdrawal", many: "withdrawals" },
  { key: "stuckPayouts", type: "stuck_payout", one: "stuck payout", many: "stuck payouts" },
];

/** "3 company applications"; "1 paused by a company". */
export const waitingText = (count: number, w: (typeof WAITING)[number]) => `${count.toLocaleString("en-US")} ${count === 1 ? w.one : w.many}`;

export const totalWaiting = (counts: WaitingCounts) => WAITING.reduce((sum, w) => sum + counts[w.key], 0);

export const INBOX_TABS: { value: InboxType | null; label: string }[] = [
  { value: null, label: "All" },
  { value: "company_pause", label: "Paused by company" },
  { value: "application", label: "Applications" },
  { value: "product_review", label: "Product reviews" },
  { value: "request", label: "Requests" },
  { value: "kyc", label: "Identity checks" },
  { value: "withdrawal", label: "Withdrawals" },
  { value: "stuck_payout", label: "Stuck payouts" },
];

/** The inbox tab from the address, or null for All. */
export const inboxType = (value: unknown): InboxType | null => INBOX_TABS.find((t) => t.value !== null && t.value === value)?.value ?? null;

export const inboxHrefFor = (type: InboxType | null) => (type ? `/inbox?type=${type}` : "/inbox");

export const LEVELS: Record<InboxLevel, { label: string; tone: BadgeTone } | null> = {
  alert: { label: "Now", tone: "danger" },
  warning: { label: "Over time", tone: "caution" },
  normal: null,
};

/**
 * A product, opened by an admin as its company. Without the company the page
 * can't read it, so the link goes to the list to find it instead.
 */
export function productHref(productId: string, companyId: string | null, tab?: string, fallback = "/products"): string {
  if (!companyId) return fallback;
  const search = new URLSearchParams({ company: companyId });
  if (tab) search.set("tab", tab);
  return `/products/${encodeURIComponent(productId)}?${search}`;
}

/** Where "Review" opens an inbox item. */
export function inboxHref(item: InboxItem): string {
  const id = encodeURIComponent(item.link.id);
  switch (item.type) {
    case "application":
      return `/applications/${id}`;
    case "product_review":
      return productHref(item.link.id, item.link.companyId, undefined, "/products?status=in_review");
    case "company_pause":
      return productHref(item.link.id, item.link.companyId, "campaign", "/campaigns?status=paused");
    case "request":
      return "/campaigns";
    case "kyc":
      return `/identity-checks/${id}`;
    case "withdrawal":
      return `/withdrawals/${id}`;
    case "stuck_payout":
      return `/investments/${id}`;
  }
}

/** How full a campaign is, 0 to 100, or null without a target. */
export const fundedPercent = (poolCents: number, targetCapCents: number | null) =>
  targetCapCents && targetCapCents > 0 ? Math.min(100, Math.round((poolCents * 100) / targetCapCents)) : null;

/** Where a company's "To do" line leads, or null when it leads nowhere. */
export function toDoHref(todo: ToDo): string | null {
  const product = todo.productId ? `/products/${encodeURIComponent(todo.productId)}` : null;
  switch (todo.kind) {
    case "sales_due":
      return product ? `${product}?tab=sales` : "/sales-data";
    case "unanswered_questions":
      return "/questions";
    case "changes_requested":
      return product;
    case "request_decided":
      return "/requests";
    default:
      return null;
  }
}
