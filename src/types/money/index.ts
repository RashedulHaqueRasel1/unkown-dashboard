import type { Actor } from "@/types/audit";
import type { KycStatus } from "@/types/investors";
import type { AutoSendResult } from "@/types/wallet";

/**
 * Deposits and withdrawals for admins (docs/admin/backend-docs/06-wallet-ops.md,
 * flows F12, F13). Both are the investor's own `Transaction` plus what only
 * staff see.
 */

/** The investor's transaction status (investor API endpoint 35). */
export type TransactionStatus = "pending" | "completed" | "failed" | "reversed";

/** Coins on the blockchain. `null` fields are ones the provider doesn't know (yet). */
export type Crypto = {
  asset: string;
  network: string;
  address: string;
  txHash: string | null;
  /** Only `https://` links are kept. */
  explorerUrl: string | null;
  confirmations: number | null;
  confirmationsRequired: number | null;
};

/** What happened to a deposit, in staff terms (the investor sees `status`). */
export type DepositStatus = "confirming" | "credited" | "below_minimum" | "wrong_network" | "duplicate" | "reversed" | "unmatched";

/** A83, A84. */
export type DepositAdmin = {
  id: string;
  status: TransactionStatus;
  currency: string;
  amountCents: number;
  reference: string;
  createdAt: string;
  completedAt: string | null;
  crypto: Crypto | null;
  /** `null` while unmatched: the provider saw the coins but no investor. */
  investor: { id: string; name: string } | null;
  adminStatus: DepositStatus;
  provider: { name: string; paymentId: string | null; receivedAt: string | null } | null;
  /** The exact coin amount, as a string ("1019.904512"). */
  onChainAmount: string | null;
  /** Set when an admin matched it by hand (A85). */
  matchedBy: Actor | null;
  note: string | null;
};

/** A85. Coins the provider received but couldn't tie to an investor. */
export type DepositMatch = { txHash: string; asset: string; network: string; investorId: string; reason: string };

export type ReviewStatus = "awaiting_review" | "on_hold" | "approved" | "rejected" | "sent" | "completed" | "failed";

/** A warning at the top of a withdrawal's review: yellow or red. */
export type WithdrawalFlag = { code: string; level: "warning" | "alert"; message: string };

export type WithdrawalAddress = {
  id: string;
  name: string;
  asset: string;
  network: string;
  address: string;
  addedAt: string;
  /** "support": added while an admin acted as the investor (F15a). */
  addedBy: "investor" | "support";
};

/** The numbers the investor confirmed (investor endpoint 38). Admins read them, never change them. */
export type WithdrawalQuote = {
  amountCents: number;
  profitPartCents: number;
  withdrawalFeeCents: number;
  networkFeeCents: number;
  receiveCents: number;
};

/** A87, A88. */
export type WithdrawalAdmin = {
  id: string;
  status: TransactionStatus;
  currency: string;
  reference: string;
  createdAt: string;
  completedAt: string | null;
  crypto: Crypto | null;
  investor: { id: string; name: string; joinedAt: string | null; kycStatus: KycStatus };
  reviewStatus: ReviewStatus;
  address: WithdrawalAddress;
  quote: WithdrawalQuote;
  flags: WithdrawalFlag[];
  history: { depositedCents: number; investedCents: number; withdrawnCents: number; lastWithdrawalAt: string | null };
  decidedBy: Actor | null;
  decidedAt: string | null;
  /** Sent to the investor with the `withdrawal_rejected` notification. */
  rejectionReason: string | null;
  /** Staff only. */
  holdNote: string | null;
  /** After approving: whether the server sent it with the payout key. Null when not tried (a replay, or not crypto). */
  send: AutoSendResult | null;
};

/** A90: one answer per withdrawal. */
export type BatchResult = { id: string; ok: boolean; code: string | null };

/** One deposit request found by its reference code ("482U 1j3A 62"), for when an investor says something went wrong. */
export type DepositLookup = {
  id: string;
  refCode: string | null;
  investor: { id: string; name: string };
  asset: string;
  network: string;
  address: string;
  amountCents: number;
  status: "open" | "paid" | "expired" | "cancelled";
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
  /** The last TXID the investor submitted (or the one credited). */
  lastTxHash: string | null;
  explorerUrl: string | null;
  submitTries: number;
  checkedAt: string | null;
  failCode: string | null;
  failNote: string | null;
  /** The credited deposit (A84), when there is one. */
  depositId: string | null;
  /** The "Needs review" row for the last TXID, with who claimed it. */
  review: { id: string; status: string; claimNote: string | null; amountCents: number; receivedAt: string } | null;
  /** Other deposits on the same address, amount and time. */
  others: { id: string; refCode: string | null; investor: { id: string; name: string }; status: string; lastTxHash: string | null; createdAt: string }[];
};
