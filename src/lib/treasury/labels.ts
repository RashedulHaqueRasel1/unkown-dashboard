import { humanize } from "@/lib/utils/format";
import type { ReserveMoveKind } from "@/types/treasury";

/** Words for the treasury and the ledger (flow F19). */

const ACCOUNTS: Record<string, string> = {
  investor_available: "Investors' Available",
  investor_pending: "Investors' pending",
  reserve_fund: "Reserve fund",
  platform_revenue: "Platform revenue",
  outside: "Outside the platform",
};

/** "Reserve fund", "Product pool (prd_1)", "Company (co_1)". */
export function accountLabel(account: string): string {
  if (ACCOUNTS[account]) return ACCOUNTS[account];
  const [kind, id] = account.split(":");
  if (kind === "product_pool" && id) return `Product pool (${id})`;
  if (kind === "company" && id) return `Company (${id})`;
  if (kind === "round" && id) return `Funding round (${id})`;
  return humanize(account);
}

/** The accounts the ledger can be filtered by (A116 `account`). */
export const LEDGER_ACCOUNTS = ["reserve_fund", "platform_revenue", "investor_available", "investor_pending", "outside"] as const;

export const LEDGER_TYPES = [
  "deposit",
  "invest",
  "invest_cancel",
  "payout_amount",
  "payout_profit",
  "payout_loss",
  "transaction_fee",
  "low_risk_protection",
  "settlement",
  "not_recovered",
  "withdrawal_hold",
  "withdrawal_sent",
  "withdrawal_fee",
  "network_fee",
  "withdrawal_release",
  "adjustment",
  "deposit_reversal",
  "reserve_top_up",
  "reserve_withdrawal",
  "revenue_transfer",
  "company_sent",
  "company_received",
  "round_release",
  "round_repayment",
  "round_return",
  "round_loss",
  "round_shortfall",
  "round_debt_repaid",
  "reversal",
] as const;

const TYPES: Record<string, string> = {
  invest_cancel: "Investment cancelled",
  payout_amount: "Payout, amount back",
  payout_profit: "Payout, profit",
  payout_loss: "Payout, loss to reserve",
  low_risk_protection: "Low risk protection",
  not_recovered: "Not recovered",
  withdrawal_hold: "Withdrawal held",
  withdrawal_release: "Withdrawal returned",
  deposit_reversal: "Deposit reversed",
  reserve_top_up: "Reserve top-up",
  reserve_withdrawal: "Taken out of reserve",
  company_sent: "Sent to company",
  company_received: "Received from company",
  round_release: "Round money sent to company",
  round_repayment: "Round paid back by company",
  round_return: "Round payout, return",
  round_loss: "Round payout, loss to company",
  round_shortfall: "Reserve covered a round",
  round_debt_repaid: "Round debt paid back to reserve",
};

export const ledgerType = (type: string) => TYPES[type] ?? humanize(type);

/** Only entries made by hand can be reversed (A123); automatic ones are fixed through their own feature. */
export const isReversible = (entry: { type: string; reversesId: string | null }) =>
  entry.reversesId === null && (entry.type.startsWith("reserve_") || entry.type === "revenue_transfer" || entry.type.startsWith("company_"));

export const RESERVE_MOVES: Record<ReserveMoveKind, { title: string; button: string; done: string; path: string }> = {
  top_up: { title: "Add money to the reserve fund", button: "Add to reserve", done: "Added to the reserve fund.", path: "/admin/treasury/reserve/top-up" },
  withdraw: { title: "Take money out of the reserve fund", button: "Take out of reserve", done: "Taken out of the reserve fund.", path: "/admin/treasury/reserve/withdraw" },
  revenue_transfer: { title: "Move platform revenue", button: "Move revenue", done: "Platform revenue moved.", path: "/admin/treasury/revenue/transfer" },
};
