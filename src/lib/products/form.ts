import { parseDollarsToCents } from "@/lib/utils/format";
import type { Plan, ProductAdmin } from "@/types/products";

/**
 * The product form (A35, A37): what people type, checked and turned into the
 * API's fields. Error keys are the API's field paths (`limits.minInvestmentCents`),
 * so the API's own 422 fields and an admin's review comments (A41) land next
 * to the same inputs. Pure, so the hook and the server action share one set of rules.
 */

/** A risk as typed: a saved one keeps its id, a new one has none. */
export type RiskInput = { id: string | null; text: string };

/** The form's fields, as typed. Money is in dollars, dates are UTC "YYYY-MM-DDTHH:mm". */
export type ProductInput = {
  name: string;
  category: string;
  description: string;
  imageFileId: string | null;
  plans: Plan[];
  investorSharePercent: string;
  minInvestment: string;
  maxInvestment: string;
  forecastMin: string;
  forecastMax: string;
  price: string;
  marginPercent: string;
  stockInMarket: string;
  target: string;
  startsAt: string;
  endsAt: string;
  risks: RiskInput[];
  documents: { fileId: string; title: string }[];
};

export const DESCRIPTION_MAX = 2000;
export const RISK_MAX = 500;
/** `minInvestmentCents ≥ 100` (03, ProductAdmin). */
export const MIN_INVESTMENT_CENTS = 100;

/**
 * What can't change by a plain save once approved (A37): these go to an admin
 * as a `change_terms` request (A44). Paths as the API names them.
 */
export const GATED_FIELDS = [
  "name",
  "category",
  "plans",
  "investorSharePercent",
  "limits.minInvestmentCents",
  "limits.maxInvestmentCents",
  "forecast.minPercent",
  "forecast.maxPercent",
  "campaign.targetCapCents",
  "campaign.startsAt",
  "campaign.endsAt",
] as const;

export type GatedField = (typeof GATED_FIELDS)[number];

const dollars = (cents: number | null) => (cents === null ? "" : String(cents / 100));
const text = (n: number | null) => (n === null ? "" : String(n));

/** "2026-12-05T13:00:00Z" → "2026-12-05T13:00", for a UTC datetime-local input. */
export const toUtcInput = (iso: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16) : "");

/** "2026-12-05T13:00" (UTC) → "2026-12-05T13:00:00.000Z", or null when it isn't a date and time. */
export function fromUtcInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value.trim())) return null;
  const ms = Date.parse(`${value.trim()}:00Z`);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** The form filled from a saved product: the campaign's values once approved, the proposal before. */
export function productToInput(p: ProductAdmin): ProductInput {
  const terms = p.campaign ?? p.proposedCampaign;
  return {
    name: p.name,
    category: p.category ?? "",
    description: p.description ?? "",
    imageFileId: p.imageFileId,
    plans: p.plans,
    investorSharePercent: text(p.investorSharePercent),
    minInvestment: dollars(p.limits.minInvestmentCents),
    maxInvestment: dollars(p.limits.maxInvestmentCents),
    forecastMin: text(p.forecast.minPercent),
    forecastMax: text(p.forecast.maxPercent),
    price: dollars(p.metrics.priceCents),
    marginPercent: text(p.metrics.marginPercent),
    stockInMarket: text(p.metrics.stockInMarket),
    target: dollars(terms.targetCapCents),
    startsAt: toUtcInput(terms.startsAt),
    endsAt: toUtcInput(terms.endsAt),
    risks: p.risks.map((r) => ({ id: r.id, text: r.text })),
    documents: p.documents,
  };
}

/** A number the person typed, `null` when empty, `NaN` when it isn't one. */
function decimal(value: string): number | null {
  const t = value.trim();
  if (!t) return null;
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

function cents(value: string): number | null {
  if (!value.trim()) return null;
  return parseDollarsToCents(value) ?? NaN;
}

function whole(value: string): number | null {
  const t = value.trim().replace(/,/g, "");
  if (!t) return null;
  return /^\d+$/.test(t) ? Number(t) : NaN;
}

/** The parsed values, before they are checked. */
export function parseProduct(input: ProductInput) {
  return {
    share: decimal(input.investorSharePercent),
    min: cents(input.minInvestment),
    max: cents(input.maxInvestment),
    forecastMin: decimal(input.forecastMin),
    forecastMax: decimal(input.forecastMax),
    price: cents(input.price),
    margin: decimal(input.marginPercent),
    stock: whole(input.stockInMarket),
    target: cents(input.target),
    startsAt: input.startsAt.trim() ? fromUtcInput(input.startsAt) : null,
    endsAt: input.endsAt.trim() ? fromUtcInput(input.endsAt) : null,
  };
}

/**
 * Problems with what was typed, by API field path. Empty fields are fine
 * here: a draft only needs a name (A35). What submitting needs is
 * `missingForReview`.
 */
export function productErrors(input: ProductInput): Record<string, string> {
  const e: Record<string, string> = {};
  const v = parseProduct(input);
  if (!input.name.trim()) e.name = "Enter the product's name.";
  else if (input.name.trim().length > 120) e.name = "Keep the name under 120 characters.";
  if (input.description.length > DESCRIPTION_MAX) e.description = `Keep the description under ${DESCRIPTION_MAX.toLocaleString("en-US")} characters.`;

  if (v.share !== null && !(v.share >= 1 && v.share <= 100)) e.investorSharePercent = "Enter a share from 1 to 100%.";
  if (Number.isNaN(v.min)) e["limits.minInvestmentCents"] = "Enter an amount in dollars, like 50.";
  else if (v.min !== null && v.min < MIN_INVESTMENT_CENTS) e["limits.minInvestmentCents"] = "The smallest investment is at least $1.00.";
  if (Number.isNaN(v.max)) e["limits.maxInvestmentCents"] = "Enter an amount in dollars, like 5,000.";
  if (v.min !== null && v.max !== null && !Number.isNaN(v.min) && !Number.isNaN(v.max) && v.min > v.max)
    e["limits.minInvestmentCents"] = "The smallest investment can't be more than the largest.";

  if (Number.isNaN(v.forecastMin)) e["forecast.minPercent"] = "Enter a percentage, like 4.";
  if (Number.isNaN(v.forecastMax)) e["forecast.maxPercent"] = "Enter a percentage, like 7.";
  if (v.forecastMin !== null && v.forecastMax !== null && v.forecastMin > v.forecastMax)
    e["forecast.minPercent"] = "The low forecast can't be more than the high one.";

  if (Number.isNaN(v.price)) e["metrics.priceCents"] = "Enter an amount in dollars, like 5.";
  if (v.margin !== null && !(v.margin >= -100 && v.margin <= 100)) e["metrics.marginPercent"] = "Enter a margin from -100 to 100%.";
  if (Number.isNaN(v.stock)) e["metrics.stockInMarket"] = "Enter a whole number.";

  if (Number.isNaN(v.target)) e["campaign.targetCapCents"] = "Enter an amount in dollars, like 50,000.";
  else if (v.target !== null && v.target <= 0) e["campaign.targetCapCents"] = "Enter a target above $0.";
  if (input.startsAt.trim() && v.startsAt === null) e["campaign.startsAt"] = "Choose a date and time.";
  if (input.endsAt.trim() && v.endsAt === null) e["campaign.endsAt"] = "Choose a date and time.";
  if (v.startsAt && v.endsAt && v.endsAt <= v.startsAt) e["campaign.endsAt"] = "The end must be after the start.";

  if (input.risks.some((r) => !r.text.trim())) e.risks = "Write each risk, or remove the empty one.";
  else if (input.risks.some((r) => r.text.trim().length > RISK_MAX)) e.risks = `Keep each risk under ${RISK_MAX} characters.`;
  return e;
}

/** The body for A35 or A37: every field while a draft. */
export function toProductChanges(input: ProductInput): Record<string, unknown> {
  const v = parseProduct(input);
  return {
    name: input.name.trim(),
    category: input.category || null,
    description: input.description.trim() || null,
    imageFileId: input.imageFileId,
    plans: input.plans,
    investorSharePercent: v.share,
    limits: { minInvestmentCents: v.min, maxInvestmentCents: v.max },
    forecast: { minPercent: v.forecastMin, maxPercent: v.forecastMax },
    metrics: { priceCents: v.price, marginPercent: v.margin, stockInMarket: v.stock },
    campaign: { targetCapCents: v.target, startsAt: v.startsAt, endsAt: v.endsAt },
    risks: input.risks.map((r) => (r.id ? { id: r.id, text: r.text.trim() } : { text: r.text.trim() })),
    documents: input.documents,
  };
}

/**
 * The body for A37 on an approved product: only what changes at once
 * (description, image, documents, metrics, and added risks). Saved risks are
 * all kept; removing one is a request.
 */
export function toLiveChanges(input: ProductInput): Record<string, unknown> {
  const all = toProductChanges(input);
  return { description: all.description, imageFileId: all.imageFileId, metrics: all.metrics, documents: all.documents, risks: all.risks };
}

/** The current value of each gated field, by path, as the API holds it. */
export function gatedValues(p: ProductAdmin): Record<GatedField, unknown> {
  const terms = p.campaign ?? p.proposedCampaign;
  return {
    name: p.name,
    category: p.category,
    plans: p.plans,
    investorSharePercent: p.investorSharePercent,
    "limits.minInvestmentCents": p.limits.minInvestmentCents,
    "limits.maxInvestmentCents": p.limits.maxInvestmentCents,
    "forecast.minPercent": p.forecast.minPercent,
    "forecast.maxPercent": p.forecast.maxPercent,
    "campaign.targetCapCents": terms.targetCapCents,
    "campaign.startsAt": terms.startsAt,
    "campaign.endsAt": terms.endsAt,
  };
}

/** The same minute: the date inputs hold minutes, so seconds the API keeps aren't a change. */
const minute = (iso: string) => Math.floor(Date.parse(iso) / 60_000);

const same = (a: unknown, b: unknown) => {
  if (typeof a === "string" && typeof b === "string" && !Number.isNaN(Date.parse(a)) && !Number.isNaN(Date.parse(b)) && /T/.test(a) && /T/.test(b))
    return minute(a) === minute(b);
  return JSON.stringify(a) === JSON.stringify(b);
};

/** The gated fields this form changes, by path: the `changes` of a `change_terms` request (A44). */
export function termsChanges(input: ProductInput, p: ProductAdmin): Record<string, unknown> {
  const v = parseProduct(input);
  const next: Record<GatedField, unknown> = {
    name: input.name.trim(),
    category: input.category || null,
    plans: input.plans,
    investorSharePercent: v.share,
    "limits.minInvestmentCents": v.min,
    "limits.maxInvestmentCents": v.max,
    "forecast.minPercent": v.forecastMin,
    "forecast.maxPercent": v.forecastMax,
    "campaign.targetCapCents": v.target,
    "campaign.startsAt": v.startsAt,
    "campaign.endsAt": v.endsAt,
  };
  const now = gatedValues(p);
  const out: Record<string, unknown> = {};
  for (const key of GATED_FIELDS) if (!same(next[key], now[key])) out[key] = next[key];
  return out;
}

/**
 * What still stops a product going for review (A38), by field path, so the
 * screen lists it before the owner sends. The API checks again.
 */
export function missingForReview(p: ProductAdmin): Record<string, string> {
  const m: Record<string, string> = {};
  const terms = p.campaign ?? p.proposedCampaign;
  if (!p.description?.trim()) m.description = "Describe the product.";
  if (p.plans.length === 0) m.plans = "Choose at least one plan.";
  if (p.investorSharePercent === null) m.investorSharePercent = "Set the investors' share.";
  if (p.limits.minInvestmentCents === null) m["limits.minInvestmentCents"] = "Set the smallest investment.";
  if (p.limits.maxInvestmentCents === null) m["limits.maxInvestmentCents"] = "Set the largest investment.";
  if (p.forecast.minPercent === null || p.forecast.maxPercent === null) m["forecast.minPercent"] = "Give a forecast range.";
  if (terms.targetCapCents === null) m["campaign.targetCapCents"] = "Set the target.";
  if (terms.startsAt === null) m["campaign.startsAt"] = "Choose when it opens.";
  if (terms.endsAt === null) m["campaign.endsAt"] = "Choose when it closes.";
  if (p.risks.length === 0) m.risks = "Add at least one risk.";
  return m;
}

/** Whether a plain save may change everything (a draft, or sent back for changes). */
export const isEditableDraft = (p: Pick<ProductAdmin, "reviewStatus">) => p.reviewStatus === "draft" || p.reviewStatus === "changes_requested";

/**
 * An admin's review comments (A41), by field path, to show next to their
 * inputs. `""` holds the comments on the whole product. Several on one field
 * are joined.
 */
export function commentsByField(comments: { field: string | null; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of comments) {
    const key = c.field ?? "";
    out[key] = out[key] ? `${out[key]} ${c.message}` : c.message;
  }
  return out;
}
