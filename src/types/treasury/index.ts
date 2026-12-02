import type { Actor } from "@/types/audit";

/**
 * The platform's money (docs/admin/backend-docs/09-money-flow.md, flow F19):
 * balances, the ledger, the reserve fund and what companies were sent and
 * paid back.
 */

/** A115. */
export type Treasury = {
  currency: string;
  balances: {
    reserveFundCents: number;
    platformRevenueCents: number;
    investorAvailableCents: number;
    investorPendingCents: number;
    frozenInProductsCents: number;
    netSentToCompaniesCents: number;
  };
  products: { productId: string; name: string; companyName: string; frozenCents: number }[];
  platformCosts: { lowRiskProtectionCents: number; notRecoveredCents: number; underpaidSettlementsCents: number };
  companiesBehind: { companyId: string; name: string; outstandingCents: number; oldestDueAt: string | null }[];
  reserveLow: boolean;
  /** The hourly check that every account matches; `null` when it hasn't run. */
  checks: { balanced: boolean; differenceCents: number; checkedAt: string } | null;
};

/** One movement between two accounts (A116). */
export type LedgerEntry = {
  id: string;
  at: string;
  type: string;
  from: string;
  to: string;
  amountCents: number;
  investorId: string | null;
  investmentId: string | null;
  productId: string | null;
  companyId: string | null;
  reference: string | null;
  note: string | null;
  by: Actor | null;
  /** Set on a reversal: the entry it undoes. */
  reversesId: string | null;
};

/** A117, A118, A119. */
export type ReserveMoveKind = "top_up" | "withdraw" | "revenue_transfer";
export type ReserveMove = { amountCents: number; reference: string; reason: string; to?: "reserve_fund" | "outside" };

/** A120, A124. */
export type ProductFunding = {
  productId: string;
  name: string;
  sentCents: number;
  profitShareDueCents: number;
  receivedCents: number;
  outstandingCents: number;
  dueThrough: string | null;
};

export type CompanyFunding = {
  currency: string;
  companyId: string;
  sentCents: number;
  profitShareDueCents: number;
  receivedCents: number;
  outstandingCents: number;
  byProduct: ProductFunding[];
  entries: LedgerEntry[];
};

/** A121. */
export type CompanySent = {
  productId: string | null;
  amountCents: number;
  asset: string;
  network: string;
  address: string;
  txHash: string;
  sentAt: string;
  reason: string;
};

/** A122. Without a hash, `reference` says how it was paid. */
export type CompanyReceived = {
  productId: string | null;
  amountCents: number;
  periodFrom: string;
  periodTo: string;
  asset: string | null;
  network: string | null;
  txHash: string | null;
  reference: string | null;
  receivedAt: string;
  reason: string | null;
};
