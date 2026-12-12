import { array, boolean, integer, isoDateTime, nullable, number, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import type { AutoSendResult, AwaitingSignature, NetworkInfo, PayoutStatus, SignPlan, TreasuryWallet, WalletAlert, WalletOverview, WalletTransfer } from "@/types/wallet";

const chainNetwork = oneOf(["TRC20", "BEP20"] as const, "TRC20");

/** Decoders for the Wallet page (`/admin/treasury-wallets`). Balances may be null (never read yet), never guessed. */

export const treasuryWallet: Decoder<TreasuryWallet> = object({
  id: string,
  label: string,
  address: string,
  network: chainNetwork,
  kind: oneOf(["hot", "cold"] as const),
  status: oneOf(["pending", "active", "disabled"] as const),
  depositsOn: boolean,
  activatesAt: isoDateTime,
  addedBy: withDefault(nullable(string), null),
  addReason: withDefault(nullable(string), null),
  disabledAt: withDefault(nullable(isoDateTime), null),
  disabledBy: withDefault(nullable(string), null),
  disableReason: withDefault(nullable(string), null),
  usdtCents: withDefault(nullable(integer), null),
  gas: withDefault(nullable(number), null),
  gasSymbol: withDefault(string, "TRX"),
  lowGas: withDefault(boolean, false),
  trx: withDefault(nullable(number), null),
  lowTrx: withDefault(boolean, false),
  balanceAt: withDefault(nullable(isoDateTime), null),
  lastTransferAt: withDefault(nullable(isoDateTime), null),
  openRequests: withDefault(integer, 0),
  createdAt: isoDateTime,
});

const walletAlert: Decoder<WalletAlert> = object({ code: string, level: oneOf(["info", "warning", "alert"] as const, "warning"), message: string });

export const awaitingSignature: Decoder<AwaitingSignature> = object({
  id: string,
  reference: string,
  state: oneOf(["approved", "sent"] as const),
  network: chainNetwork,
  auto: withDefault(boolean, false),
  investor: object({ id: string, name: string }),
  to: string,
  receiveCents: integer,
  approvedAt: withDefault(nullable(isoDateTime), null),
  approvedBy: withDefault(nullable(string), null),
  signingBy: withDefault(nullable(string), null),
  txHash: withDefault(nullable(string), null),
  explorerUrl: withDefault(nullable(string), null),
  fromAddress: withDefault(nullable(string), null),
  broadcastAt: withDefault(nullable(isoDateTime), null),
  chainNote: withDefault(nullable(string), null),
});

const walletTransfer: Decoder<WalletTransfer> = object({
  id: string,
  wallet: string,
  direction: oneOf(["in", "out"] as const),
  kind: string,
  amountCents: integer,
  from: string,
  to: string,
  txHash: string,
  explorerUrl: string,
  blockAt: isoDateTime,
});

const networkInfo: Decoder<NetworkInfo> = object({
  network: chainNetwork,
  chain: oneOf(["nile", "mainnet", "testnet"] as const, "testnet"),
  usdtContract: string,
  explorerBase: string,
});

const payoutStatus: Decoder<PayoutStatus> = object({
  network: chainNetwork,
  keyLoaded: withDefault(boolean, false),
  address: withDefault(nullable(string), null),
  onPage: withDefault(boolean, false),
  walletLabel: withDefault(nullable(string), null),
});

export const walletOverview: Decoder<WalletOverview> = object({
  network: oneOf(["nile", "mainnet"] as const),
  networks: withDefault(array(networkInfo, { skipInvalid: true }), []),
  payout: withDefault(array(payoutStatus, { skipInvalid: true }), []),
  autoSendMaxCents: withDefault(integer, 0),
  autoSendDailyCents: withDefault(integer, 0),
  usdtContract: string,
  explorerBase: string,
  providerOn: withDefault(boolean, false),
  wallets: array(treasuryWallet),
  totals: object({
    hotCents: integer,
    coldCents: integer,
    onChainCents: integer,
    investorWalletsCents: integer,
    booksCents: integer,
    differenceCents: integer,
    toSendCents: integer,
    hotTargetCents: integer,
  }),
  alerts: withDefault(array(walletAlert, { skipInvalid: true }), []),
  awaitingSignature: array(awaitingSignature),
  recentTransfers: withDefault(array(walletTransfer, { skipInvalid: true }), []),
});

export const walletUnlockGrant: Decoder<{ walletToken: string; expiresAt: string }> = object({ walletToken: string, expiresAt: isoDateTime });

export const signPlan: Decoder<SignPlan> = object({
  id: string,
  reference: string,
  network: oneOf(["nile", "mainnet"] as const),
  usdtContract: string,
  to: string,
  amountUnits: string,
  receiveCents: integer,
  feeLimitSun: integer,
  fromAddresses: array(object({ label: string, address: string })),
  lockedUntil: isoDateTime,
});

/** "Send again": sent with its transaction ID, or the server's reason for not sending. */
export const autoSendResult: Decoder<AutoSendResult> = (input, path) => {
  const head = object({ sent: boolean })(input, path);
  if (!head.ok) return head;
  if (head.value.sent) {
    const s = object({ txHash: string })(input, path);
    return s.ok ? { ok: true, value: { sent: true, txHash: s.value.txHash } } : s;
  }
  const n = object({ reason: withDefault(string, "unknown"), message: withDefault(string, "It wasn't sent.") })(input, path);
  return n.ok ? { ok: true, value: { sent: false, reason: n.value.reason, message: n.value.message } } : n;
};
