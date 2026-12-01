import { array, integer, isoDateTime, nullable, number, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import { page } from "@/lib/api/schemas/companies";
import type { Campaign, CampaignChange, ChangeRequest, ProductAdmin } from "@/types/products";

/** Decoders for docs/admin/backend-docs/03-products-campaigns.md. */

const REQUEST_TYPES = ["resume", "change_terms", "close", "remove_risk", "correction"] as const;
const REQUEST_STATUSES = ["pending", "approved", "rejected", "cancelled", "expired"] as const;

/** Any JSON value: request `changes` and `current` hold numbers, dates or ids by field path. */
const anyRecord: Decoder<Record<string, unknown>> = (input, path = "$") =>
  input !== null && typeof input === "object" && !Array.isArray(input)
    ? { ok: true, value: input as Record<string, unknown> }
    : { ok: false, path, expected: "object", received: input === null ? "null" : Array.isArray(input) ? "array" : typeof input };

export const campaign: Decoder<Campaign> = object({
  status: oneOf(["scheduled", "live", "paused", "fully_funded", "closed", "completed"] as const),
  currency: oneOf(["USD"] as const),
  targetCapCents: integer,
  poolCents: integer,
  investorCount: integer,
  startsAt: isoDateTime,
  endsAt: isoDateTime,
  runningCents: integer,
  runningCount: integer,
  autoRenewCount: integer,
  watcherCount: integer,
  pausedAt: nullable(isoDateTime),
  pausedBy: nullable(actor),
  pauseReason: nullable(string),
  pausesLast30Days: integer,
});

const noProposal = { targetCapCents: null, startsAt: null, endsAt: null };

export const productAdmin: Decoder<ProductAdmin> = object({
  id: string,
  slug: string,
  company: object({ id: string, slug: string, name: string }),
  reviewStatus: oneOf(["draft", "in_review", "changes_requested", "approved"] as const),
  name: string,
  imageFileId: nullable(string),
  imageUrl: nullable(string),
  category: nullable(string),
  description: nullable(string),
  plans: array(oneOf(["high_risk", "low_risk"] as const)),
  // A draft only needs a name (A35), so the terms may still be empty.
  investorSharePercent: nullable(number),
  limits: object({ minInvestmentCents: nullable(integer), maxInvestmentCents: nullable(integer) }),
  forecast: object({ minPercent: nullable(number), maxPercent: nullable(number) }),
  metrics: object({ priceCents: nullable(integer), marginPercent: nullable(number), stockInMarket: nullable(integer) }),
  risks: array(object({ id: string, text: string })),
  documents: array(object({ fileId: string, title: string })),
  campaign: nullable(campaign),
  // Not in 03 yet: where a draft's proposed target and dates come back. Missing means none proposed.
  proposedCampaign: withDefault(
    object({ targetCapCents: nullable(integer), startsAt: nullable(isoDateTime), endsAt: nullable(isoDateTime) }),
    noProposal,
  ),
  reviewComments: array(object({ field: nullable(string), message: string, by: actor, at: isoDateTime })),
  openRequests: array(object({ id: string, type: oneOf(REQUEST_TYPES), status: oneOf(REQUEST_STATUSES) })),
  submittedAt: nullable(isoDateTime),
  approvedAt: nullable(isoDateTime),
  createdAt: isoDateTime,
});

export const changeRequest: Decoder<ChangeRequest> = object({
  id: string,
  type: oneOf(REQUEST_TYPES),
  status: oneOf(REQUEST_STATUSES),
  product: object({ id: string, name: string }),
  company: object({ id: string, name: string }),
  changes: anyRecord,
  current: anyRecord,
  reason: string,
  requestedBy: actor,
  requestedAt: isoDateTime,
  decidedBy: nullable(actor),
  decidedAt: nullable(isoDateTime),
  decisionReason: nullable(string),
});

/** A list that may come as a bare array or as a page (A34, A45 say "[]"; rule S13 says pages). */
export function listOf<T>(item: Decoder<T>): Decoder<T[]> {
  return (input, path) => {
    if (Array.isArray(input)) return array(item)(input, path);
    const res = page(item)(input, path);
    return res.ok ? { ok: true, value: res.value.data } : res;
  };
}

/**
 * A43, A44, A49: a company owner's call answers the request (`202`), an
 * admin's the product, applied at once. The shape says which.
 */
export const campaignChange: Decoder<CampaignChange> = (input, path) => {
  const asRequest = changeRequest(input, path);
  if (asRequest.ok) return { ok: true, value: { kind: "request", request: asRequest.value } };
  const asProduct = productAdmin(input, path);
  return asProduct.ok ? { ok: true, value: { kind: "applied", product: asProduct.value } } : asProduct;
};
