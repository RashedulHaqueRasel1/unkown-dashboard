import { array, boolean, integer, isoDateTime, nullable, number, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type {
  InvestmentAdmin,
  InvestmentDetail,
  InvestmentEvent,
  InvestmentResult,
  PayoutCalculation,
  PayoutPreview,
  PayoutSettlement,
  StuckPayout,
} from "@/types/investments";

/** Decoders for docs/admin/backend-docs/07-investments-payouts.md. */

// An unknown status reads as "calculating": staff look at it, and A100 refuses anything not calculating.
const investmentStatus = oneOf(["active", "calculating", "paid_out", "cancelled"] as const, "calculating");
const plan = oneOf(["high_risk", "low_risk"] as const);
// An unknown reason reads as "error": the system failed in a way we can't name.
const stuckReason = oneOf(["data_missing", "data_flagged", "error"] as const, "error");

const result: Decoder<InvestmentResult> = object({
  payoutCents: integer,
  profitCents: integer,
  transactionFeeCents: integer,
  endUnitValue: number,
  paidOutAt: isoDateTime,
});

const settlement: Decoder<PayoutSettlement> = object({
  at: isoDateTime,
  by: withDefault(nullable(actor), null),
  cause: withDefault(string, "correction"),
  requestId: withDefault(nullable(string), null),
  oldPayoutCents: integer,
  newPayoutCents: integer,
  differenceCents: integer,
  takenCents: withDefault(integer, 0),
  notRecoveredCents: withDefault(integer, 0),
});

const periodsUsed = withDefault(nullable(object({ from: isoDateTime, to: isoDateTime, count: integer })), null);

const calculation: Decoder<PayoutCalculation> = object({
  startUnitValue: number,
  endUnitValue: withDefault(nullable(number), null),
  grossCents: withDefault(nullable(integer), null),
  profitCents: withDefault(nullable(integer), null),
  lowRiskFloorApplied: withDefault(boolean, false),
  transactionFeeCents: withDefault(nullable(integer), null),
  payoutCents: withDefault(nullable(integer), null),
  periodsUsed,
  formulaType: withDefault(nullable(string), null),
  settlements: withDefault(array(settlement, { skipInvalid: true }), [] as PayoutSettlement[]),
});

const investmentShape = {
  id: string,
  product: object({ slug: withDefault(string, ""), name: string, imageUrl: withDefault(nullable(string), null), companyName: withDefault(string, "") }),
  productId: string,
  companyId: withDefault(nullable(string), null),
  investor: object({ id: string, name: string }),
  plan,
  lockDays: integer,
  currency: withDefault(string, "USD"),
  amountCents: integer,
  status: investmentStatus,
  autoRenew: withDefault(boolean, false),
  createdAt: isoDateTime,
  maturesAt: isoDateTime,
  cancellableUntil: withDefault(nullable(isoDateTime), null),
  startUnitValue: number,
  currentUnitValue: withDefault(nullable(number), null),
  currentValueCents: withDefault(nullable(integer), null),
  result: withDefault(nullable(result), null),
  renewedFromId: withDefault(nullable(string), null),
  renewedToId: withDefault(nullable(string), null),
  transactionFeePercent: withDefault(nullable(number), null),
  createdBy: withDefault(nullable(actor), null),
  calculation: withDefault(nullable(calculation), null),
  stuck: withDefault(
    nullable(object({ since: isoDateTime, reason: stuckReason, missingPeriods: withDefault(array(isoDateTime, { skipInvalid: true }), [] as string[]) })),
    null,
  ),
};

/** A97. */
export const investmentAdmin: Decoder<InvestmentAdmin> = object(investmentShape);

const event: Decoder<InvestmentEvent> = object({ type: string, at: isoDateTime, actor: withDefault(nullable(actor), null) });

/** A98: the investment and its timeline. Events the app can't read are left out, not the page. */
export const investmentDetail: Decoder<InvestmentDetail> = object({
  ...investmentShape,
  events: withDefault(array(event, { skipInvalid: true }), [] as InvestmentEvent[]),
});

/** A99. */
export const stuckPayout: Decoder<StuckPayout> = object({
  investmentId: string,
  product: object({ id: string, name: string, companyName: withDefault(string, "") }),
  investorName: string,
  amountCents: integer,
  maturesAt: isoDateTime,
  reason: stuckReason,
  missingPeriods: withDefault(array(isoDateTime, { skipInvalid: true }), [] as string[]),
});

const preview = object({
  startUnitValue: number,
  endUnitValue: number,
  grossCents: integer,
  profitCents: integer,
  lowRiskFloorApplied: withDefault(boolean, false),
  transactionFeeCents: integer,
  payoutCents: integer,
  periodsUsed,
});

/**
 * A100 with `dryRun`: the calculation as it would be, either bare or as
 * `{ calculation }`. Every figure is required: money is never paid on a
 * guessed number.
 */
export const payoutPreview: Decoder<PayoutPreview> = (input, path) => {
  const wrapped = input && typeof input === "object" && "calculation" in input ? (input as { calculation: unknown }).calculation : input;
  return preview(wrapped, path);
};
