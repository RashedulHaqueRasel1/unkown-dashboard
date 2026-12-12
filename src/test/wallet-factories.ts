import type { AwaitingSignature, SignPlan, TreasuryWallet, WalletOverview } from "@/types/wallet";

/** API answers for the Wallet page tests. */

export const HOT = "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8";
export const TO = "TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf";
export const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
export const TXID = "a".repeat(64);

export function makeTreasuryWallet(overrides: Partial<TreasuryWallet> = {}): TreasuryWallet {
  return {
    id: "tw_1",
    label: "Hot 1",
    address: HOT,
    network: "TRC20",
    kind: "hot",
    status: "active",
    depositsOn: true,
    activatesAt: "2026-12-09T10:00:00Z",
    addedBy: "Arif",
    addReason: "First hot wallet.",
    disabledAt: null,
    disabledBy: null,
    disableReason: null,
    usdtCents: 500000,
    gas: 120.5,
    gasSymbol: "TRX",
    lowGas: false,
    trx: 120.5,
    lowTrx: false,
    balanceAt: "2026-12-10T10:00:00Z",
    lastTransferAt: null,
    openRequests: 2,
    createdAt: "2026-12-08T10:00:00Z",
    ...overrides,
  };
}

export function makeAwaiting(overrides: Partial<AwaitingSignature> = {}): AwaitingSignature {
  return {
    id: "wd_1",
    reference: "WD-12345678",
    state: "approved",
    network: "TRC20",
    auto: false,
    investor: { id: "u_1", name: "Amina Rahman" },
    to: TO,
    receiveCents: 4900,
    approvedAt: "2026-12-10T09:00:00Z",
    approvedBy: "Arif",
    signingBy: null,
    txHash: null,
    explorerUrl: null,
    fromAddress: null,
    broadcastAt: null,
    chainNote: null,
    ...overrides,
  };
}

export function makeWalletOverview(overrides: Partial<WalletOverview> = {}): WalletOverview {
  return {
    network: "nile",
    networks: [
      { network: "TRC20", chain: "nile", usdtContract: USDT, explorerBase: "https://nile.tronscan.org/#/transaction/" },
      { network: "BEP20", chain: "testnet", usdtContract: "0x337610d27c682e347c9cd60bd4b3b107c9d34ddd", explorerBase: "https://testnet.bscscan.com/tx/" },
    ],
    payout: [
      { network: "TRC20", keyLoaded: true, address: HOT, onPage: true, walletLabel: "Hot 1" },
      { network: "BEP20", keyLoaded: false, address: null, onPage: false, walletLabel: null },
    ],
    autoSendMaxCents: 500000,
    autoSendDailyCents: 2000000,
    usdtContract: USDT,
    explorerBase: "https://nile.tronscan.org/#/transaction/",
    providerOn: true,
    wallets: [makeTreasuryWallet()],
    totals: { hotCents: 500000, coldCents: 0, onChainCents: 500000, investorWalletsCents: 400000, booksCents: 500000, differenceCents: 0, toSendCents: 4900, hotTargetCents: 0 },
    alerts: [{ code: "low_trx", level: "warning", message: "Hot 1 has under 30 TRX." }],
    awaitingSignature: [makeAwaiting()],
    recentTransfers: [
      { id: "tt_1", wallet: "Hot 1", direction: "in", kind: "deposit", amountCents: 10037, from: TO, to: HOT, txHash: TXID, explorerUrl: `https://nile.tronscan.org/#/transaction/${TXID}`, blockAt: "2026-12-10T09:30:00Z" },
    ],
    ...overrides,
  };
}

export function makeSignPlan(overrides: Partial<SignPlan> = {}): SignPlan {
  return {
    id: "wd_1",
    reference: "WD-12345678",
    network: "nile",
    usdtContract: USDT,
    to: TO,
    amountUnits: "49000000",
    receiveCents: 4900,
    feeLimitSun: 100000000,
    fromAddresses: [{ label: "Hot 1", address: HOT }],
    lockedUntil: "2026-12-10T10:10:00Z",
    ...overrides,
  };
}
