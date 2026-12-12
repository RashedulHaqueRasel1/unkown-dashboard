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
  /** What open funding rounds would need from the reserve fund if companies paid nothing more. */
  roundExposureCents: number;
  /** The reserve fund holds less than that. */
  reserveShort: boolean;
  /** Crypto is on: adding to the reserve takes the TXID of USDT sent to one of our wallets, checked on the chain. */
  reserveByTx: boolean;
  /** The admin wallet in parts, so each kind of money is clear (09, "Round money"). */
  adminWallet: AdminWallet | null;
  /** Every company with a funding round: its account with the admin, round by round. */
  companies: CompanyLedger[];
  /** The hourly check that every account matches; `null` when it hasn't run. */
  checks: { balanced: boolean; differenceCents: number; checkedAt: string } | null;
};

export type AdminWallet = {
  fundingRaisedCents: number;
  paidToInvestorsCents: number;
  paidToCompaniesCents: number;
  receivedFromCompaniesCents: number;
  reserveFundCents: number;
  investorWalletsCents: number;
  runningInvestmentsCents: number;
  platformRevenueCents: number;
  companiesOweCents: number;
  adminOwesCompaniesCents: number;
  debtToReserveCents: number;
};

/** A company's account with the admin. `balanceCents` above 0: the admin owes the company; below 0: the company owes the admin. */
export type CompanyLedger = {
  companyId: string;
  name: string;
  raisedCents: number;
  paidCents: number;
  receivedCents: number;
  debtCents: number;
  balanceCents: number;
  rounds: RoundFunding[];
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
export type ReserveMove =
  | { amountCents: number; reference: string; reason: string; to?: "reserve_fund" | "outside" }
  /** A117 with crypto on: the amount comes from the chain. */
  | { network: "TRC20" | "BEP20"; txHash: string; reason: string };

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
  /** Funding rounds: sent, paid back, still owed, and what the reserve fund covered (09, "Round money"). */
  rounds: RoundFunding[];
  /** What the company owes the reserve fund for earlier rounds. It no longer blocks a new round. */
  roundDebtCents: number;
  /** Over all rounds: above 0 the admin owes the company, below 0 the company owes the admin. */
  balanceCents: number;
  entries: LedgerEntry[];
};

export type RoundFunding = {
  productId: string;
  name: string;
  round: number;
  plan: "high_risk" | "low_risk";
  raisedCents: number;
  releasedCents: number;
  repaidCents: number;
  owedCents: number;
  shortCents: number;
  debtCents: number;
  /** This round's account: above 0 the admin owes the company, below 0 the company owes the admin. */
  balanceCents: number;
  /** What the admin can pay the company now. */
  releasableCents: number;
  status: string | null;
  payoutAt: string | null;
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
