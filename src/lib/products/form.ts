import { parseDollarsToCents } from "@/lib/utils/format";
import { fromZoneInput, toZoneInput } from "@/lib/utils/time";
import { roundChanges, roundErrors, roundMissing, roundMissingInput, roundToInput, type RoundInput } from "@/lib/products/round";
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
  /** Up to 6 (MAX_IMAGES); the first is the cover. */
  images: { fileId: string; url: string }[];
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
} & RoundInput;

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
  // Funding round. A slot's result isn't here: it changes at once, for new investments only.
  "round.ownContributionCents",
  "round.fixedReturnPercent",
  "round.returnMinPercent",
  "round.returnMaxPercent",
  "round.slotHours",
  "round.workEndsAt",
  "round.payoutAt",
] as const;

export type GatedField = (typeof GATED_FIELDS)[number];

const dollars = (cents: number | null) => (cents === null ? "" : String(cents / 100));
const text = (n: number | null) => (n === null ? "" : String(n));
/**
 * The investors' share as set: the API keeps an empty draft share as 0, and a
 * funding round has none (its return is fixed or set per slot), so both read as not set.
 */
const savedShare = (p: Pick<ProductAdmin, "investorSharePercent" | "fundingModel">) =>
  p.fundingModel === "round" || !p.investorSharePercent ? null : p.investorSharePercent;

/** Dates and times are typed in Bangladesh time (lib/utils/time). */
export { fromZoneInput, toZoneInput };

/** The form filled from a saved product: the campaign's values once approved, the proposal before. */
export function productToInput(p: ProductAdmin): ProductInput {
  const terms = p.campaign ?? p.proposedCampaign;
  return {
    name: p.name,
    category: p.category ?? "",
    description: p.description ?? "",
    images: p.images.flatMap((i) => (i.fileId ? [{ fileId: i.fileId, url: i.url }] : [])),
    plans: p.plans,
    investorSharePercent: text(savedShare(p)),
    minInvestment: dollars(p.limits.minInvestmentCents),
    maxInvestment: dollars(p.limits.maxInvestmentCents),
    forecastMin: text(p.forecast.minPercent),
    forecastMax: text(p.forecast.maxPercent),
    price: dollars(p.metrics.priceCents),
    marginPercent: text(p.metrics.marginPercent),
    stockInMarket: text(p.metrics.stockInMarket),
    target: dollars(terms.targetCapCents),
    startsAt: toZoneInput(terms.startsAt),
    endsAt: toZoneInput(terms.endsAt),
    risks: p.risks.map((r) => ({ id: r.id, text: r.text })),
    documents: p.documents,
    ...roundToInput(p),
  };
}

/**
 * The form after a save, from what the API answered. A new risk or document
 * gets its id there, and a later save must send that id, or the API reads
 * the saved risk as removed. On a live product only the fields that changed
 * at once are taken; term changes not confirmed yet stay as typed.
 */
export function afterSave(current: ProductInput, saved: ProductAdmin, live: boolean): ProductInput {
  const fresh = productToInput(saved);
  if (!live) return fresh;
  return { ...current, description: fresh.description, images: fresh.images, risks: fresh.risks, documents: fresh.documents, price: fresh.price, marginPercent: fresh.marginPercent, stockInMarket: fresh.stockInMarket };
}

/**
 * Starts the form again once an admin approves the product, so it shows the
 * approved terms instead of what was typed into the draft before.
 */
export const formKey = (p: Pick<ProductAdmin, "id" | "approvedAt">) => [p.id, p.approvedAt ?? ""].join("|");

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
    // A round has no share; its input is hidden, so whatever it holds is not sent.
    share: input.fundingModel === "round" ? null : decimal(input.investorSharePercent),
    min: cents(input.minInvestment),
    max: cents(input.maxInvestment),
    forecastMin: decimal(input.forecastMin),
    forecastMax: decimal(input.forecastMax),
    price: cents(input.price),
    margin: decimal(input.marginPercent),
    stock: whole(input.stockInMarket),
    target: cents(input.target),
    startsAt: input.startsAt.trim() ? fromZoneInput(input.startsAt) : null,
    endsAt: input.endsAt.trim() ? fromZoneInput(input.endsAt) : null,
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

  Object.assign(e, roundErrors(input, input.plans, input.endsAt));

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
    imageFileIds: input.images.map((i) => i.fileId),
    plans: input.plans,
    investorSharePercent: v.share,
    limits: { minInvestmentCents: v.min, maxInvestmentCents: v.max },
    forecast: { minPercent: v.forecastMin, maxPercent: v.forecastMax },
    metrics: { priceCents: v.price, marginPercent: v.margin, stockInMarket: v.stock },
    campaign: { targetCapCents: v.target, startsAt: v.startsAt, endsAt: v.endsAt },
    risks: input.risks.map((r) => (r.id ? { id: r.id, text: r.text.trim() } : { text: r.text.trim() })),
    documents: input.documents,
    fundingModel: input.fundingModel,
    ...(input.fundingModel === "round" ? { round: roundChanges(input, input.plans) } : {}),
  };
}

/**
 * The body for A37 on an approved product: only what changes at once
 * (description, image, documents, metrics, and added risks). Saved risks are
 * all kept; removing one is a request.
 */
export function toLiveChanges(input: ProductInput): Record<string, unknown> {
  const all = toProductChanges(input);
  const live = { description: all.description, imageFileIds: all.imageFileIds, metrics: all.metrics, documents: all.documents, risks: all.risks };
  // A slot's result, range and reason change at once on a live round; investments already made keep theirs.
  if (input.plans[0] !== "high_risk") return live;
  const r = roundChanges(input, input.plans);
  return { ...live, round: { slotRates: r.slotRates, slotTerms: r.slotTerms } };
}

/** The current value of each gated field, by path, as the API holds it. */
export function gatedValues(p: ProductAdmin): Record<GatedField, unknown> {
  const terms = p.campaign ?? p.proposedCampaign;
  return {
    name: p.name,
    category: p.category,
    plans: p.plans,
    investorSharePercent: savedShare(p),
    "limits.minInvestmentCents": p.limits.minInvestmentCents,
    "limits.maxInvestmentCents": p.limits.maxInvestmentCents,
    "forecast.minPercent": p.forecast.minPercent,
    "forecast.maxPercent": p.forecast.maxPercent,
    "campaign.targetCapCents": terms.targetCapCents,
    "campaign.startsAt": terms.startsAt,
    "campaign.endsAt": terms.endsAt,
    "round.ownContributionCents": p.round?.ownContributionCents ?? null,
    "round.fixedReturnPercent": p.round?.fixedReturnPercent ?? null,
    "round.returnMinPercent": p.round?.returnMinPercent ?? null,
    "round.returnMaxPercent": p.round?.returnMaxPercent ?? null,
    "round.slotHours": p.round?.slotHours ?? [],
    "round.workEndsAt": p.round?.workEndsAt ?? null,
    "round.payoutAt": p.round?.payoutAt ?? null,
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
    ...roundTerms(input, p),
  };
  const now = gatedValues(p);
  const out: Record<string, unknown> = {};
  for (const key of GATED_FIELDS) if (!same(next[key], now[key])) out[key] = next[key];
  return out;
}

/** A round's gated values from the form. */
function roundTerms(input: ProductInput, p: ProductAdmin) {
  const now = gatedValues(p);
  const r = roundChanges(input, input.plans);
  const low = input.plans[0] === "low_risk";
  return {
    "round.ownContributionCents": r.ownContributionCents,
    "round.fixedReturnPercent": low ? r.fixedReturnPercent : now["round.fixedReturnPercent"],
    "round.returnMinPercent": low ? r.returnMinPercent : now["round.returnMinPercent"],
    "round.returnMaxPercent": low ? r.returnMaxPercent : now["round.returnMaxPercent"],
    "round.slotHours": low ? now["round.slotHours"] : r.slotHours,
    "round.workEndsAt": low ? r.workEndsAt : now["round.workEndsAt"],
    "round.payoutAt": low ? r.payoutAt : now["round.payoutAt"],
  };
}

/**
 * What still stops a product going for review (A38), by field path, so the
 * screen lists it before the owner sends. The API checks again.
 */
export function missingForReview(p: ProductAdmin): Record<string, string> {
  const m: Record<string, string> = {};
  const terms = p.campaign ?? p.proposedCampaign;
  // The API keeps an empty draft field as "", 0 or null; each counts as not filled in (the same rules as A38).
  if (!p.category) m.category = "Choose a category.";
  if (!p.description?.trim()) m.description = "Describe the product.";
  if (p.plans.length === 0) m.plans = "Choose at least one plan.";
  if (p.fundingModel !== "round" && !(p.investorSharePercent !== null && p.investorSharePercent >= 1)) m.investorSharePercent = "Set the investors' share.";
  const min = p.limits.minInvestmentCents;
  const max = p.limits.maxInvestmentCents;
  if (min === null || min < 100) m["limits.minInvestmentCents"] = "Set the smallest investment.";
  if (max === null || max === 0) m["limits.maxInvestmentCents"] = "Set the largest investment.";
  else if (min !== null && max < min) m["limits.maxInvestmentCents"] = "The largest investment can't be below the smallest.";
  // A round's return is fixed or set per slot, so it has no forecast.
  if (p.fundingModel !== "round" && (p.forecast.minPercent === null || p.forecast.maxPercent === null)) m["forecast.minPercent"] = "Give a forecast range.";
  if (terms.targetCapCents === null) m["campaign.targetCapCents"] = "Set the target.";
  if (terms.startsAt === null) m["campaign.startsAt"] = "Choose when it opens.";
  if (terms.endsAt === null) m["campaign.endsAt"] = "Choose when it closes.";
  if (p.risks.length === 0) m.risks = "Add at least one risk.";
  if (p.fundingModel === "round") Object.assign(m, roundMissing(p));
  return m;
}

/**
 * The product's own problems in an answer to A38 or A40 (`422` with `fields`),
 * as labelled lines. The dialog's own fields (`startsAt`, `reason`) show next
 * to their inputs instead.
 */
export function reviewProblems(fields: Record<string, string>, label: (path: string) => string): { field: string; label: string; message: string }[] {
  return Object.entries(fields)
    .filter(([field]) => field !== "startsAt" && field !== "reason")
    .map(([field, message]) => ({ field, label: label(field), message }));
}

/**
 * `missingForReview` for what is typed in the form: the checklist above the
 * form follows the inputs as they are filled in, before anything is saved.
 * The same messages, so the list reads the same before and after Save.
 */
export function missingForInput(input: ProductInput): Record<string, string> {
  const m: Record<string, string> = {};
  const v = parseProduct(input);
  const n = (x: number | null) => (x === null || Number.isNaN(x) ? null : x);
  const round = input.fundingModel === "round";
  if (!input.category) m.category = "Choose a category.";
  if (!input.description.trim()) m.description = "Describe the product.";
  if (input.plans.length === 0) m.plans = "Choose at least one plan.";
  const share = n(v.share);
  if (!round && !(share !== null && share >= 1)) m.investorSharePercent = "Set the investors' share.";
  const min = n(v.min);
  const max = n(v.max);
  if (min === null || min < MIN_INVESTMENT_CENTS) m["limits.minInvestmentCents"] = "Set the smallest investment.";
  if (max === null || max === 0) m["limits.maxInvestmentCents"] = "Set the largest investment.";
  else if (min !== null && max < min) m["limits.maxInvestmentCents"] = "The largest investment can't be below the smallest.";
  if (!round && (n(v.forecastMin) === null || n(v.forecastMax) === null)) m["forecast.minPercent"] = "Give a forecast range.";
  const target = n(v.target);
  if (target === null || target === 0) m["campaign.targetCapCents"] = "Set the target.";
  if (v.startsAt === null) m["campaign.startsAt"] = "Choose when it opens.";
  if (v.endsAt === null) m["campaign.endsAt"] = "Choose when it closes.";
  if (!input.risks.some((r) => r.text.trim())) m.risks = "Add at least one risk.";
  if (round) Object.assign(m, roundMissingInput(input, input.plans));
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
