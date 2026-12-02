import type { Actor } from "@/types/audit";
import type { Plan } from "@/types/products";

/**
 * Investments and payouts for admins (docs/admin/backend-docs/07-investments-payouts.md,
 * flows F14, F18). An `InvestmentAdmin` is the investor's own `Investment`
 * plus what only staff see.
 */

export type InvestmentStatus = "active" | "calculating" | "paid_out" | "cancelled";

/** Filled in at payout (investor shared object "Investment"). */
export type InvestmentResult = {
  payoutCents: number;
  /** Negative for a loss. */
  profitCents: number;
  transactionFeeCents: number;
  endUnitValue: number;
  paidOutAt: string;
};

/** One later correction of a paid-out investment ("Settling a correction"). */
export type PayoutSettlement = {
  at: string;
  by: Actor | null;
  cause: string;
  requestId: string | null;
  oldPayoutCents: number;
  newPayoutCents: number;
  differenceCents: number;
  takenCents: number;
  notRecoveredCents: number;
};

/** The sales periods a payout read. */
export type PeriodsUsed = { from: string; to: string; count: number };

/**
 * How a payout was (or would be) worked out. Before payout only
 * `startUnitValue` is known; the rest is `null`.
 */
export type PayoutCalculation = {
  startUnitValue: number;
  endUnitValue: number | null;
  grossCents: number | null;
  profitCents: number | null;
  lowRiskFloorApplied: boolean;
  transactionFeeCents: number | null;
  payoutCents: number | null;
  periodsUsed: PeriodsUsed | null;
  formulaType: string | null;
  settlements: PayoutSettlement[];
};

/** A100 with `dryRun`: every figure is known. The preview can't be edited. */
export type PayoutPreview = {
  startUnitValue: number;
  endUnitValue: number;
  grossCents: number;
  profitCents: number;
  lowRiskFloorApplied: boolean;
  transactionFeeCents: number;
  payoutCents: number;
  periodsUsed: PeriodsUsed | null;
};

export type StuckReason = "data_missing" | "data_flagged" | "error";

/** Why a payout is waiting, while it is. */
export type StuckInfo = { since: string; reason: StuckReason; missingPeriods: string[] };

/** A97, A98. */
export type InvestmentAdmin = {
  id: string;
  product: { slug: string; name: string; imageUrl: string | null; companyName: string };
  productId: string;
  companyId: string | null;
  investor: { id: string; name: string };
  plan: Plan;
  lockDays: number;
  currency: string;
  amountCents: number;
  status: InvestmentStatus;
  autoRenew: boolean;
  createdAt: string;
  maturesAt: string;
  cancellableUntil: string | null;
  startUnitValue: number;
  currentUnitValue: number | null;
  currentValueCents: number | null;
  result: InvestmentResult | null;
  renewedFromId: string | null;
  renewedToId: string | null;
  /** The rate kept from when it started. */
  transactionFeePercent: number | null;
  /** Shows when an admin invested while acting as the investor. */
  createdBy: Actor | null;
  calculation: PayoutCalculation | null;
  stuck: StuckInfo | null;
};

export type InvestmentEventType = "invested" | "started" | "calculating" | "paid_out" | "renewed" | "cancelled";

/** The investor's timeline (endpoint 50), with who did it. */
export type InvestmentEvent = { type: string; at: string; actor: Actor | null };

/** A98. */
export type InvestmentDetail = InvestmentAdmin & { events: InvestmentEvent[] };

/** A99: `"calculating"` for over 2 hours past `maturesAt`. */
export type StuckPayout = {
  investmentId: string;
  product: { id: string; name: string; companyName: string };
  investorName: string;
  amountCents: number;
  maturesAt: string;
  reason: StuckReason;
  missingPeriods: string[];
};

/** A100. `useLatestData` treats missing periods as zero sales. */
export type PayoutRun = { useLatestData: boolean; reason: string };

/** A105. */
export type FakeDeposit = { asset: string; network: string; amountCents: number };

/** A106. */
export type GeneratedSales = { days: number; averageRevenueCents: number };

/** Which record the test buttons act on (flow F18). */
export type TestTarget = { kind: "investment" | "investor" | "product"; id: string };
