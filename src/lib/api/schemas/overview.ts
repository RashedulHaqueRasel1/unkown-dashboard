import { array, boolean, integer, isoDateTime, nullable, number, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import { dashboardAttention, dashboardWaiting } from "@/lib/api/schemas/dashboard";
import type { Flow, Overview, OverviewRange } from "@/types/overview";

/**
 * The live Overview. The headline money and counts are required: a missing
 * one would read as zero. Lists drop a broken row rather than hide the screen,
 * and figures the screen can do without default to empty.
 */

export const OVERVIEW_RANGES = ["today", "4h", "12h", "24h", "3d", "7d", "15d", "1m", "2m", "3m", "4m", "5m", "6m", "all"] as const satisfies readonly OverviewRange[];

const count = withDefault(integer, 0);
const cents = withDefault(integer, 0);
const list = <T>(item: Decoder<T>) => withDefault(array(item, { skipInvalid: true }), []);
const flow: Decoder<Flow> = object({ cents: integer, count: integer });
const change = withDefault(nullable(number), null);
const reserveState = oneOf(["ok", "low", "short"] as const, "ok");

const countdownRound = object({
  productId: string,
  name: string,
  companyName: string,
  plan: string,
  status: string,
  at: withDefault(nullable(isoDateTime), null),
  poolCents: cents,
  targetCapCents: cents,
});

export const overview: Decoder<Overview> = object({
  generatedAt: isoDateTime,
  version: count,
  range: oneOf(OVERVIEW_RANGES),
  window: object({ from: isoDateTime, to: isoDateTime, stepMs: integer }),
  totals: object({
    investors: integer,
    activeInvestors: count,
    repeatInvestors: count,
    frozenInvestors: count,
    kyc: object({ not_started: count, pending: count, approved: count, rejected: count }),
    companies: integer,
    activeCompanies: count,
    suspendedCompanies: count,
    rounds: object({ comingSoon: count, live: count, inProgress: count, finished: count }),
  }),
  money: object({
    reserveFundCents: integer,
    reserveAlertBelowCents: cents,
    roundExposureCents: cents,
    reserveState,
    walletsCents: withDefault(nullable(integer), null),
    owedToInvestorsCents: withDefault(integer, 0),
    freeReserveCents: withDefault(nullable(integer), null),
    reserveBacked: withDefault(nullable(boolean), null),
    investorWalletsCents: integer,
    investorAvailableCents: cents,
    investorPendingCents: cents,
    runningInvestmentsCents: integer,
    platformRevenueCents: integer,
    expensesAllTimeCents: cents,
    companiesOweCents: cents,
    adminOwesCompaniesCents: cents,
    debtToReserveCents: cents,
    ledger: withDefault(nullable(object({ balanced: boolean, differenceCents: integer, checkedAt: isoDateTime })), null),
  }),
  cashIn: object({ pendingCents: cents, pendingCount: count, stuckOver1h: count }),
  cashOut: object({ waitingReview: flow, onHold: flow, approvedToSend: flow }),
  period: object({
    invested: flow,
    deposits: flow,
    withdrawals: flow,
    payouts: flow,
    netFlowCents: integer,
    investors: count,
    newInvestors: count,
    firstTimeInvestors: count,
    averageInvestmentCents: cents,
    byPlan: list(object({ plan: oneOf(["low_risk", "high_risk"] as const), cents: integer, count: integer })),
    slots: list(object({ slotHours: integer, cents: integer, count: integer })),
    cancelled: count,
    investorProfitCents: cents,
    investorLossCents: cents,
    topInvestors: list(object({ investorId: string, username: string, cents: integer, count: integer })),
    revenueCents: integer,
    costs: object({
      lowRiskProtectionCents: cents,
      notRecoveredCents: cents,
      underpaidSettlementsCents: cents,
      reserveCoveredCompaniesCents: cents,
      expensesCents: cents,
      totalCents: integer,
    }),
    profitCents: integer,
    expensesByCategory: list(object({ category: string, cents: integer, count: integer })),
    depositsFailed: count,
    firstTimeDepositors: count,
    depositsByCoin: list(object({ asset: string, network: withDefault(string, ""), cents: integer, count: integer })),
    withdrawalsRejected: count,
    withdrawalsFailed: count,
    averageApprovalMs: withDefault(nullable(number), null),
    changes: object({ invested: change, deposits: change, withdrawals: change, payouts: change }),
  }),
  series: list(object({ at: isoDateTime, invested: cents, deposits: cents, withdrawals: cents, payouts: cents })),
  obligations: object({
    windows: list(object({ within: oneOf(["24h", "7d", "30d"] as const), investments: integer, principalCents: integer, profitCents: integer, totalCents: integer })),
    reserveFundCents: integer,
    shortSoon: list(
      object({ productId: string, name: string, companyId: string, companyName: string, payoutAt: withDefault(nullable(isoDateTime), null), shortCents: integer }),
    ),
  }),
  companies: list(
    object({
      companyId: string,
      name: string,
      raisedCents: integer,
      paidCents: integer,
      receivedCents: integer,
      debtCents: integer,
      balanceCents: integer,
      liveRounds: count,
      rounds: count,
    }),
  ),
  companiesBehind: list(object({ companyId: string, name: string, outstandingCents: integer, oldestDueAt: withDefault(nullable(isoDateTime), null) })),
  countdowns: object({
    closing: list(countdownRound),
    opening: list(countdownRound),
    payouts: list(countdownRound),
    slots: list(object({ investmentId: string, name: string, username: string, slotHours: withDefault(nullable(integer), null), amountCents: integer, at: isoDateTime })),
  }),
  alerts: object({
    waiting: dashboardWaiting,
    attention: dashboardAttention,
    reserveState,
    ledgerBalanced: withDefault(nullable(boolean), null),
  }),
  feed: list(object({ id: string, at: isoDateTime, kind: string, amountCents: cents, title: string, detail: withDefault(string, "") })),
});
