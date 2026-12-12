import type { AdminDashboard } from "@/types/dashboard";

/** The admin's live Overview (`GET /admin/overview?range=`). Money in cents; times ISO. */

export type OverviewRange = "today" | "4h" | "12h" | "24h" | "3d" | "7d" | "15d" | "1m" | "2m" | "3m" | "4m" | "5m" | "6m" | "all";

/** An amount and how many payments made it. */
export type Flow = { cents: number; count: number };

/** One chart bucket: what moved in it. */
export type FlowPoint = { at: string; invested: number; deposits: number; withdrawals: number; payouts: number };

export type FlowKey = "invested" | "deposits" | "withdrawals" | "payouts";

export type ReserveState = "ok" | "low" | "short";

export type OverviewTotals = {
  investors: number;
  activeInvestors: number;
  repeatInvestors: number;
  frozenInvestors: number;
  kyc: { not_started: number; pending: number; approved: number; rejected: number };
  companies: number;
  activeCompanies: number;
  suspendedCompanies: number;
  rounds: { comingSoon: number; live: number; inProgress: number; finished: number };
};

export type OverviewMoney = {
  reserveFundCents: number;
  reserveAlertBelowCents: number;
  roundExposureCents: number;
  reserveState: ReserveState;
  /** USDT in all our TRON and BEP-20 wallets, as last read from the chains. Null with crypto off or never read. */
  walletsCents: number | null;
  /** What investors could ask back: Available, Pending and running investments. */
  owedToInvestorsCents: number;
  /** Wallets minus what investors are owed: the reserve that really exists. */
  freeReserveCents: number | null;
  /** False when the booked reserve is more than the wallets can back. */
  reserveBacked: boolean | null;
  investorWalletsCents: number;
  investorAvailableCents: number;
  investorPendingCents: number;
  runningInvestmentsCents: number;
  platformRevenueCents: number;
  expensesAllTimeCents: number;
  companiesOweCents: number;
  adminOwesCompaniesCents: number;
  debtToReserveCents: number;
  ledger: { balanced: boolean; differenceCents: number; checkedAt: string } | null;
};

export type OverviewCosts = {
  lowRiskProtectionCents: number;
  notRecoveredCents: number;
  underpaidSettlementsCents: number;
  reserveCoveredCompaniesCents: number;
  expensesCents: number;
  totalCents: number;
};

export type OverviewPeriod = Record<FlowKey, Flow> & {
  netFlowCents: number;
  investors: number;
  newInvestors: number;
  firstTimeInvestors: number;
  averageInvestmentCents: number;
  byPlan: { plan: "low_risk" | "high_risk"; cents: number; count: number }[];
  slots: { slotHours: number; cents: number; count: number }[];
  cancelled: number;
  investorProfitCents: number;
  investorLossCents: number;
  topInvestors: { investorId: string; username: string; cents: number; count: number }[];
  revenueCents: number;
  costs: OverviewCosts;
  profitCents: number;
  expensesByCategory: { category: string; cents: number; count: number }[];
  depositsFailed: number;
  firstTimeDepositors: number;
  depositsByCoin: { asset: string; network: string; cents: number; count: number }[];
  withdrawalsRejected: number;
  withdrawalsFailed: number;
  averageApprovalMs: number | null;
  /** Percent against the same length of time just before; null when there is nothing to compare with. */
  changes: Record<FlowKey, number | null>;
};

export type ObligationWindow = { within: "24h" | "7d" | "30d"; investments: number; principalCents: number; profitCents: number; totalCents: number };

export type CompanyRow = {
  companyId: string;
  name: string;
  raisedCents: number;
  paidCents: number;
  receivedCents: number;
  debtCents: number;
  balanceCents: number;
  liveRounds: number;
  rounds: number;
};

export type CountdownRound = {
  productId: string;
  name: string;
  companyName: string;
  plan: string;
  status: string;
  at: string | null;
  poolCents: number;
  targetCapCents: number;
};

export type SlotCountdown = { investmentId: string; name: string; username: string; slotHours: number | null; amountCents: number; at: string };

export type FeedItem = { id: string; at: string; kind: string; amountCents: number; title: string; detail: string };

export type Overview = {
  generatedAt: string;
  /** The live event this answer is up to date with. */
  version: number;
  range: OverviewRange;
  window: { from: string; to: string; stepMs: number };
  totals: OverviewTotals;
  money: OverviewMoney;
  cashIn: { pendingCents: number; pendingCount: number; stuckOver1h: number };
  cashOut: { waitingReview: Flow; onHold: Flow; approvedToSend: Flow };
  period: OverviewPeriod;
  series: FlowPoint[];
  obligations: {
    windows: ObligationWindow[];
    reserveFundCents: number;
    shortSoon: { productId: string; name: string; companyId: string; companyName: string; payoutAt: string | null; shortCents: number }[];
  };
  companies: CompanyRow[];
  companiesBehind: { companyId: string; name: string; outstandingCents: number; oldestDueAt: string | null }[];
  countdowns: { closing: CountdownRound[]; opening: CountdownRound[]; payouts: CountdownRound[]; slots: SlotCountdown[] };
  alerts: { waiting: AdminDashboard["waiting"]; attention: AdminDashboard["attention"]; reserveState: ReserveState; ledgerBalanced: boolean | null };
  feed: FeedItem[];
};

/** How the Overview keeps up: a live stream, polling when the stream is down, or not yet started. */
export type LiveMode = "connecting" | "live" | "polling";

/** "Add expense" (POST /admin/treasury/expenses). */
export type ExpenseCategory = "servers" | "salaries" | "marketing" | "legal" | "bank_and_network_fees" | "office" | "other";
export type ExpenseSource = "platform_revenue" | "reserve_fund";
export type ExpenseInput = { amount: string; category: ExpenseCategory; paidFrom: ExpenseSource; spentOn: string; reference: string; reason: string };
export type Expense = { amountCents: number; category: ExpenseCategory; paidFrom: ExpenseSource; spentAt: string; reference: string | null; reason: string };
