import type { SignPlan, TronNetwork } from "@/types/wallet";

/**
 * Talking to TronLink (the browser wallet) without a library. The console
 * never holds a key: TronLink builds, shows and signs the transfer, the admin
 * presses Confirm there. These helpers only check what TronLink is about to
 * sign against what the API said to send.
 */

/** The part of TronLink's injected `tronWeb` the console uses. */
export type TronWebLike = {
  ready?: boolean;
  defaultAddress?: { base58?: string | false };
  fullNode?: { host?: string };
  address: { toHex: (base58: string) => string };
  transactionBuilder: {
    triggerSmartContract: (
      contract: string,
      fn: string,
      options: { feeLimit: number },
      params: { type: string; value: string }[],
      from: string,
    ) => Promise<{ result?: { result?: boolean }; transaction?: TronTransaction }>;
  };
  trx: {
    sign: (tx: TronTransaction) => Promise<TronTransaction>;
    sendRawTransaction: (tx: TronTransaction) => Promise<{ result?: boolean; txid?: string; code?: string; message?: string }>;
  };
};

export type TronTransaction = {
  txID?: string;
  raw_data?: { contract?: { parameter?: { value?: { data?: string; owner_address?: string; contract_address?: string } } }[] };
};

/** Which network TronLink is on, from its node address. */
export function networkOf(host: string | undefined): TronNetwork | "other" {
  const h = (host ?? "").toLowerCase();
  if (h.includes("nile")) return "nile";
  if (h.includes("shasta")) return "other";
  if (h.includes("trongrid.io") || h.includes("tronstack") || h.includes("api.tron")) return "mainnet";
  return "other";
}

export const networkName = (n: TronNetwork | "other") => (n === "nile" ? "Nile (test network)" : n === "mainnet" ? "Tron Mainnet" : "another network");

/**
 * Whether the transaction TronLink built pays exactly `plan`: the USDT
 * contract, `transfer(to, amount)`, from `from`. Checked before the admin is
 * asked to sign, so a wrong address or amount never reaches the Confirm screen.
 */
export function transferMatches(tx: TronTransaction | undefined, plan: Pick<SignPlan, "to" | "amountUnits" | "usdtContract">, from: string, toHex: (a: string) => string): boolean {
  const value = tx?.raw_data?.contract?.[0]?.parameter?.value;
  const data = (value?.data ?? "").toLowerCase();
  if (!/^a9059cbb[0-9a-f]{128}$/.test(data)) return false;
  const hex = (a: string) => toHex(a).toLowerCase().replace(/^0x/, "");
  const to = hex(plan.to).replace(/^41/, "");
  if (data.slice(8 + 24, 8 + 64) !== to) return false;
  if (BigInt(`0x${data.slice(72, 136)}`) !== BigInt(plan.amountUnits)) return false;
  if ((value?.contract_address ?? "").toLowerCase() !== hex(plan.usdtContract)) return false;
  return (value?.owner_address ?? "").toLowerCase() === hex(from);
}

/** A plain sentence for what TronLink or the chain answered. */
export function tronLinkError(error: unknown): string {
  const text = typeof error === "string" ? error : error instanceof Error ? error.message : "";
  if (/cancel|reject|declin|denied/i.test(text)) return "You cancelled in TronLink. Nothing was sent.";
  if (/balance|energy|bandwidth/i.test(text)) return "TronLink says the wallet can't pay for this. Check its TRX and USDT balance.";
  return text ? `TronLink said: ${text.slice(0, 160)}` : "TronLink didn't answer. Nothing was sent.";
}
