import type { Actor } from "@/types/audit";

/** Products, campaigns and requests (docs/admin/backend-docs/03-products-campaigns.md). */

/** The product's way to approval. Investors never see it. */
export type ReviewStatus = "draft" | "in_review" | "changes_requested" | "approved";

/** Set once approved. Investors see it. */
export type CampaignStatus = "scheduled" | "live" | "paused" | "fully_funded" | "closed" | "completed";

export type Plan = "high_risk" | "low_risk";

/**
 * How the product raises money (03, "Funding rounds"). Every product is a
 * funding round: one project, set dates, one plan. Classic was removed.
 */
export type FundingModel = "round";

/** The slot lengths a High risk round can open, in hours. */
export type RoundSlot = 4 | 8 | 12 | 16 | 24;

/** A round's money once approved (09, "Round money"). */
export type RoundMoney = {
  raisedCents: number;
  releasedAt: string | null;
  /** Sent from the round to the company. */
  releasedCents: number;
  /** Paid back by the company into the round. */
  repaidCents: number;
  /** Investments not paid yet, and what they will be paid (amount plus the locked percent). */
  runningCents: number;
  owedCents: number;
  /** What the round holds now. */
  cashCents: number;
  /** How much more the company must pay back so everyone is paid. */
  shortCents: number;
  /** What the reserve fund covered for this round. */
  reserveCents: number;
  /** Of that, what the company still owes the reserve fund. */
  debtCents: number;
};

/**
 * A funding round's terms. The company and admins see every slot's result;
 * investors never do before their slot ends.
 */
export type RoundTerms = {
  plan: Plan | null;
  ownContributionCents: number | null;
  /** Low risk: the real return, hidden from investors until payout. */
  fixedReturnPercent: number | null;
  /** Low risk: the range investors see; the real return sits inside it. */
  returnMinPercent: number | null;
  returnMaxPercent: number | null;
  slotHours: RoundSlot[];
  slotRates: { slotHours: RoundSlot; percent: number }[];
  /** High risk: each slot's range investors see (in x, 4x = $100 to $400), and the hidden reason shown at payout. */
  slotTerms: SlotTerm[];
  workEndsAt: string | null;
  payoutAt: string | null;
  money: RoundMoney | null;
};

export type SlotTerm = { slotHours: RoundSlot; minX: number; maxX: number; reason: string };

/** A gallery image; the first is the cover. */
export type ProductImage = { fileId: string | null; url: string };

export type Campaign = {
  status: CampaignStatus;
  currency: "USD";
  targetCapCents: number;
  poolCents: number;
  investorCount: number;
  startsAt: string;
  endsAt: string;
  /** What a pause or close affects. */
  runningCents: number;
  runningCount: number;
  autoRenewCount: number;
  watcherCount: number;
  pausedAt: string | null;
  pausedBy: Actor | null;
  pauseReason: string | null;
  pausesLast30Days: number;
};

/** An admin's note from A41: next to its field (a path like `limits.minInvestmentCents`), or on the whole product. */
export type ReviewComment = { field: string | null; message: string; by: Actor; at: string };

export type Risk = { id: string; text: string };

export type RequestType = "resume" | "change_terms" | "close" | "remove_risk" | "correction";
export type RequestStatus = "pending" | "approved" | "rejected" | "cancelled" | "expired";

export type ProductAdmin = {
  id: string;
  slug: string;
  company: { id: string; slug: string; name: string };
  reviewStatus: ReviewStatus;
  name: string;
  imageFileId: string | null;
  imageUrl: string | null;
  /** Up to 6; the first is the cover. */
  images: ProductImage[];
  category: string | null;
  description: string | null;
  plans: Plan[];
  investorSharePercent: number | null;
  limits: { minInvestmentCents: number | null; maxInvestmentCents: number | null };
  forecast: { minPercent: number | null; maxPercent: number | null };
  metrics: { priceCents: number | null; marginPercent: number | null; stockInMarket: number | null };
  risks: Risk[];
  documents: { fileId: string; title: string }[];
  campaign: Campaign | null;
  /**
   * What the company proposes before approval (A37 takes them while a draft).
   * Once approved, the campaign holds the real values.
   */
  proposedCampaign: { targetCapCents: number | null; startsAt: string | null; endsAt: string | null };
  fundingModel: FundingModel;
  /** Set for a funding round. */
  round: RoundTerms | null;
  /** What the company owes the reserve fund over all its rounds. It no longer blocks review; admins see a warning. */
  companyDebtCents: number;
  reviewComments: ReviewComment[];
  openRequests: { id: string; type: RequestType; status: RequestStatus }[];
  submittedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
};

/** A44: a change the company asks for, and an admin decides (A47, A48). */
export type ChangeRequest = {
  id: string;
  type: RequestType;
  status: RequestStatus;
  product: { id: string; name: string };
  company: { id: string; name: string };
  /** The new values, by field path. */
  changes: Record<string, unknown>;
  /** The present value of every field in `changes`. */
  current: Record<string, unknown>;
  reason: string;
  requestedBy: Actor;
  requestedAt: string;
  decidedBy: Actor | null;
  decidedAt: string | null;
  decisionReason: string | null;
};

/** A43, A44, A49 answer a request (`202`) for a company owner, or the product (applied at once) for an admin. */
export type CampaignChange = { kind: "request"; request: ChangeRequest } | { kind: "applied"; product: ProductAdmin };
