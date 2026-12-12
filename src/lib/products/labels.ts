import type { BadgeTone } from "@/components/ui";
import { formatCents, formatNumber, formatTime, humanize } from "@/lib/utils/format";
import type { CampaignStatus, Plan, RequestStatus, RequestType, ReviewStatus } from "@/types/products";

/** Words and badge colours for products, campaigns and requests. The words carry the meaning (plan, section 8). */

type Label<V extends string> = { value: V; label: string; tone: BadgeTone };

export const REVIEW_STATUSES: Label<ReviewStatus>[] = [
  { value: "draft", label: "Draft", tone: "neutral" },
  { value: "in_review", label: "In review", tone: "caution" },
  { value: "changes_requested", label: "Changes asked", tone: "danger" },
  { value: "approved", label: "Approved", tone: "success" },
];

export const CAMPAIGN_STATUSES: Label<CampaignStatus>[] = [
  { value: "scheduled", label: "Scheduled", tone: "neutral" },
  { value: "live", label: "Live", tone: "live" },
  { value: "paused", label: "Paused", tone: "caution" },
  { value: "fully_funded", label: "Fully funded", tone: "success" },
  { value: "closed", label: "Closed", tone: "neutral" },
  { value: "completed", label: "Completed", tone: "neutral" },
];

export const REQUEST_STATUSES: Label<RequestStatus>[] = [
  { value: "pending", label: "Waiting for admin", tone: "caution" },
  { value: "approved", label: "Approved", tone: "success" },
  { value: "rejected", label: "Rejected", tone: "danger" },
  { value: "cancelled", label: "Cancelled", tone: "neutral" },
  { value: "expired", label: "Expired", tone: "neutral" },
];

const find = <V extends string>(list: Label<V>[], value: V): Label<V> => list.find((s) => s.value === value) ?? list[0];

export const reviewStatus = (status: ReviewStatus) => find(REVIEW_STATUSES, status);
export const campaignStatus = (status: CampaignStatus) => find(CAMPAIGN_STATUSES, status);
export const requestStatus = (status: RequestStatus) => find(REQUEST_STATUSES, status);

/** One label for a product in a list: the campaign once there is one, the review before. */
export const productStatus = (p: { reviewStatus: ReviewStatus; campaign: { status: CampaignStatus } | null }) =>
  p.campaign ? campaignStatus(p.campaign.status) : reviewStatus(p.reviewStatus);

export const PLANS: { value: Plan; label: string; hint: string }[] = [
  { value: "high_risk", label: "High risk", hint: "24 hours" },
  { value: "low_risk", label: "Low risk", hint: "7 or 15 days" },
];

export const planLabel = (plan: Plan) => PLANS.find((p) => p.value === plan)?.label ?? humanize(plan);

export const REQUEST_TYPES: Record<RequestType, string> = {
  resume: "Resume",
  change_terms: "Change terms",
  close: "Close",
  remove_risk: "Remove a risk",
  correction: "Correction",
};

export const PRODUCT_SORTS = [
  { value: "-createdAt", label: "Newest first" },
  { value: "name", label: "Name A to Z" },
  { value: "campaign.endsAt", label: "Closing soonest" },
];

/** Field paths (from A41 comments and A44 changes) in words. */
const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  category: "Category",
  description: "Description",
  imageFileId: "Image",
  imageFileIds: "Images",
  plans: "Plans",
  "round.ownContributionCents": "Own money",
  "round.fixedReturnPercent": "Real return",
  "round.returnMinPercent": "Range investors see, low",
  "round.returnMaxPercent": "Range investors see, high",
  "round.slotHours": "Slots",
  "round.slotRates": "Slot results",
  "round.slotTerms": "Slot ranges and reasons",
  "round.workEndsAt": "Work ends",
  "round.payoutAt": "Payout day",
  investorSharePercent: "Investors' share",
  "limits.minInvestmentCents": "Smallest investment",
  "limits.maxInvestmentCents": "Largest investment",
  "forecast.minPercent": "Forecast, low",
  "forecast.maxPercent": "Forecast, high",
  "metrics.priceCents": "Unit price",
  "metrics.marginPercent": "Margin",
  "metrics.stockInMarket": "Stock in the market",
  risks: "Risks",
  riskId: "Risk",
  documents: "Documents",
  "campaign.targetCapCents": "Target",
  "campaign.startsAt": "Opens",
  "campaign.endsAt": "Closes",
  period: "Period",
  unitsSold: "Units sold",
  revenueCents: "Revenue",
  profitCents: "Profit",
};

export const fieldLabel = (path: string | null) => (path === null ? "Whole product" : (FIELD_LABELS[path] ?? humanize(path.split(".").pop())));

/** A value from a request's `changes` or `current`, as people read it. */
export function formatFieldValue(path: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") {
    if (path.endsWith("Cents")) return formatCents(value);
    if (path.endsWith("Percent")) return `${value}%`;
    return formatNumber(value);
  }
  if (typeof value === "string" && (path.endsWith("At") || path.endsWith("Date") || path === "period")) return Number.isNaN(Date.parse(value)) ? value : formatTime(value);
  if (Array.isArray(value)) return value.map((v) => (typeof v === "string" ? humanize(v) : JSON.stringify(v))).join(", ");
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}
