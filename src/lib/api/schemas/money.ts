import { array, boolean, integer, isoDateTime, nullable, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import { autoSendResult } from "@/lib/api/schemas/wallet";
import type { BatchResult, Crypto, DepositAdmin, DepositLookup, WithdrawalAdmin, WithdrawalFlag } from "@/types/money";

/** Decoders for docs/admin/backend-docs/06-wallet-ops.md. */

// As in the investor app: an unknown status reads as "pending", so nothing says money arrived when it can't tell.
const transactionStatus = oneOf(["pending", "completed", "failed", "reversed"] as const, "pending");
// Unknown staff statuses read as the ones that need a person to look.
const depositStatus = oneOf(["confirming", "credited", "below_minimum", "wrong_network", "duplicate", "reversed", "unmatched"] as const, "confirming");
const reviewStatus = oneOf(["awaiting_review", "on_hold", "approved", "rejected", "sent", "completed", "failed"] as const, "awaiting_review");
const kycStatus = oneOf(["not_started", "pending", "approved", "rejected"] as const, "pending");

/** Only `https://` explorer links are kept (investor endpoint 35). */
const httpsLink: Decoder<string | null> = (input, path) => {
  const res = withDefault(nullable(string), null)(input, path);
  return res.ok && res.value !== null && !res.value.startsWith("https://") ? { ok: true, value: null } : res;
};

const crypto: Decoder<Crypto> = object({
  asset: string,
  network: string,
  address: string,
  txHash: withDefault(nullable(string), null),
  explorerUrl: httpsLink,
  confirmations: withDefault(nullable(integer), null),
  confirmationsRequired: withDefault(nullable(integer), null),
});

const transactionShape = {
  id: string,
  status: transactionStatus,
  currency: withDefault(string, "USD"),
  reference: string,
  createdAt: isoDateTime,
  completedAt: withDefault(nullable(isoDateTime), null),
  crypto: withDefault(nullable(crypto), null),
};

export const depositAdmin: Decoder<DepositAdmin> = object({
  ...transactionShape,
  amountCents: integer,
  investor: withDefault(nullable(object({ id: string, name: string })), null),
  adminStatus: depositStatus,
  provider: withDefault(
    nullable(object({ name: string, paymentId: withDefault(nullable(string), null), receivedAt: withDefault(nullable(isoDateTime), null) })),
    null,
  ),
  onChainAmount: withDefault(nullable(string), null),
  matchedBy: withDefault(nullable(actor), null),
  note: withDefault(nullable(string), null),
});

// Unknown levels read as "alert": a warning the app doesn't know is treated as the serious kind.
const flag: Decoder<WithdrawalFlag> = object({ code: string, level: oneOf(["warning", "alert"] as const, "alert"), message: string });

/** The amounts are required: approving money on a guessed number is worse than an error. */
export const withdrawalAdmin: Decoder<WithdrawalAdmin> = object({
  ...transactionShape,
  investor: object({ id: string, name: string, joinedAt: withDefault(nullable(isoDateTime), null), kycStatus: withDefault(kycStatus, "pending") }),
  reviewStatus,
  address: object({
    id: string,
    name: withDefault(string, "Saved address"),
    asset: string,
    network: string,
    address: string,
    addedAt: isoDateTime,
    // An unknown source is flagged like support's: someone should look.
    addedBy: oneOf(["investor", "support"] as const, "support"),
  }),
  quote: object({ amountCents: integer, profitPartCents: integer, withdrawalFeeCents: integer, networkFeeCents: integer, receiveCents: integer }),
  flags: withDefault(array(flag, { skipInvalid: true }), [] as WithdrawalFlag[]),
  history: object({ depositedCents: integer, investedCents: integer, withdrawnCents: integer, lastWithdrawalAt: withDefault(nullable(isoDateTime), null) }),
  decidedBy: withDefault(nullable(actor), null),
  decidedAt: withDefault(nullable(isoDateTime), null),
  rejectionReason: withDefault(nullable(string), null),
  holdNote: withDefault(nullable(string), null),
  send: withDefault(nullable(autoSendResult), null),
});

/** A90. */
export const batchResults: Decoder<BatchResult[]> = (input, path) => {
  const res = object({ results: array(object({ id: string, ok: boolean, code: withDefault(nullable(string), null) })) })(input, path);
  return res.ok ? { ok: true, value: res.value.results } : res;
};

const party = object({ id: string, name: string });

/** Deposit lookup by reference code. */
export const depositLookup: Decoder<DepositLookup> = object({
  id: string,
  refCode: withDefault(nullable(string), null),
  investor: party,
  asset: string,
  network: string,
  address: string,
  amountCents: integer,
  status: oneOf(["open", "paid", "expired", "cancelled"] as const),
  createdAt: isoDateTime,
  expiresAt: isoDateTime,
  paidAt: withDefault(nullable(isoDateTime), null),
  lastTxHash: withDefault(nullable(string), null),
  explorerUrl: withDefault(nullable(string), null),
  submitTries: withDefault(integer, 0),
  checkedAt: withDefault(nullable(isoDateTime), null),
  failCode: withDefault(nullable(string), null),
  failNote: withDefault(nullable(string), null),
  depositId: withDefault(nullable(string), null),
  review: withDefault(
    nullable(object({ id: string, status: string, claimNote: withDefault(nullable(string), null), amountCents: integer, receivedAt: isoDateTime })),
    null,
  ),
  others: withDefault(
    array(
      object({
        id: string,
        refCode: withDefault(nullable(string), null),
        investor: party,
        status: string,
        lastTxHash: withDefault(nullable(string), null),
        createdAt: isoDateTime,
      }),
    ),
    [],
  ),
});
