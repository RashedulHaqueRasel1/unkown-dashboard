/**
 * The Wallet page (`/admin/treasury-wallets`): our USDT wallets on TRON
 * (TRC-20) and BNB Smart Chain (BEP-20), by address only. The payout key
 * stays encrypted in the server's settings: the page only learns whether it
 * is loaded and which address it sends from.
 */

export type ChainNetwork = "TRC20" | "BEP20";

export type WalletKind = "hot" | "cold";
export type WalletStatus = "pending" | "active" | "disabled";

export type TreasuryWallet = {
  id: string;
  label: string;
  address: string;
  network: ChainNetwork;
  kind: WalletKind;
  /** pending: added under 24 hours ago, not shown to investors yet. */
  status: WalletStatus;
  depositsOn: boolean;
  activatesAt: string;
  addedBy: string | null;
  addReason: string | null;
  disabledAt: string | null;
  disabledBy: string | null;
  disableReason: string | null;
  /** Null until the chain was read once. */
  usdtCents: number | null;
  /** TRX on TRON, BNB on BEP-20: what sending USDT costs. Null until read. */
  gas: number | null;
  gasSymbol: string;
  lowGas: boolean;
  trx: number | null;
  lowTrx: boolean;
  balanceAt: string | null;
  lastTransferAt: string | null;
  openRequests: number;
  createdAt: string;
};

export type WalletAlert = { code: string; level: "info" | "warning" | "alert"; message: string };

/** An approved withdrawal waiting for an admin to send it with TronLink, or sent and waiting for the chain. */
export type AwaitingSignature = {
  id: string;
  reference: string;
  state: "approved" | "sent";
  network: ChainNetwork;
  /** The server sent it with the payout key. */
  auto: boolean;
  investor: { id: string; name: string };
  to: string;
  receiveCents: number;
  approvedAt: string | null;
  approvedBy: string | null;
  /** Someone else's name while they are sending it (10 minutes). */
  signingBy: string | null;
  txHash: string | null;
  explorerUrl: string | null;
  fromAddress: string | null;
  broadcastAt: string | null;
  /** What the chain said when it did not match or failed. */
  chainNote: string | null;
};

export type WalletTransfer = {
  id: string;
  wallet: string;
  direction: "in" | "out";
  kind: string;
  amountCents: number;
  from: string;
  to: string;
  txHash: string;
  explorerUrl: string;
  blockAt: string;
};

export type WalletTotals = {
  hotCents: number;
  coldCents: number;
  onChainCents: number;
  investorWalletsCents: number;
  booksCents: number;
  differenceCents: number;
  toSendCents: number;
  hotTargetCents: number;
};

export type TronNetwork = "nile" | "mainnet";

/** Which chain each network is on, and its USDT contract. */
export type NetworkInfo = { network: ChainNetwork; chain: "nile" | "mainnet" | "testnet"; usdtContract: string; explorerBase: string };

/** Whether the server can send on a network by itself. Never the key. */
export type PayoutStatus = { network: ChainNetwork; keyLoaded: boolean; address: string | null; onPage: boolean; walletLabel: string | null };

export type WalletOverview = {
  network: TronNetwork;
  networks: NetworkInfo[];
  payout: PayoutStatus[];
  autoSendMaxCents: number;
  autoSendDailyCents: number;
  usdtContract: string;
  explorerBase: string;
  providerOn: boolean;
  wallets: TreasuryWallet[];
  totals: WalletTotals;
  alerts: WalletAlert[];
  awaitingSignature: AwaitingSignature[];
  recentTransfers: WalletTransfer[];
};

export type WalletUnlock = { expiresAt: string };

/** What the API says to send (`sign-start`): the browser never decides the amount or the address. */
export type SignPlan = {
  id: string;
  reference: string;
  network: TronNetwork;
  usdtContract: string;
  to: string;
  /** USDT with 6 decimals, as a string of digits. */
  amountUnits: string;
  receiveCents: number;
  feeLimitSun: number;
  fromAddresses: { label: string; address: string }[];
  lockedUntil: string;
};

export type NewWalletValues = { label: string; network: ChainNetwork; address: string; kind: WalletKind; reason: string };

/** What "Send again" answered: sent, or why the server didn't. */
export type AutoSendResult = { sent: true; txHash: string } | { sent: false; reason: string; message: string };

/** A transfer sent from any of our wallets, entered by hand. */
export type ManualTxValues = { txHash: string; fromAddress: string };
