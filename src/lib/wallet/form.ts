import type { ChainNetwork, NewWalletValues } from "@/types/wallet";

/** Checks for the Wallet page's forms, run before anything reaches the API. */

export const emptyNewWallet = (network: ChainNetwork = "TRC20"): NewWalletValues => ({ label: "", network, address: "", kind: "hot", reason: "" });

export const NETWORK_LABEL: Record<ChainNetwork, string> = { TRC20: "TRON (TRC-20)", BEP20: "BNB Smart Chain (BEP-20)" };

/** A Tron address: T, then 33 base58 characters (the API also checks its checksum). */
export const isTronAddress = (value: unknown): value is string => typeof value === "string" && /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(value.trim());

/** A BEP-20 (BNB Smart Chain) address: 0x and 40 hex characters. */
export const isBscAddress = (value: unknown): value is string => typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value.trim());

/** An address on this network. */
export const isAddressOn = (network: ChainNetwork, value: unknown): value is string => (network === "BEP20" ? isBscAddress(value) : isTronAddress(value));

/** A Tron transaction ID: 64 hex characters. */
export const isTxHash = (value: unknown): value is string => typeof value === "string" && /^[0-9a-fA-F]{64}$/.test(value.trim());

/** A transaction ID on this network: 64 hex on TRON, 0x and 64 hex on BEP-20 (the 0x is optional when pasted). */
export const isTxHashOn = (network: ChainNetwork, value: unknown): value is string =>
  typeof value === "string" && (network === "BEP20" ? /^(0x)?[0-9a-fA-F]{64}$/.test(value.trim()) : isTxHash(value));

export function newWalletErrors(v: Partial<NewWalletValues> | null | undefined): Record<string, string> {
  const errors: Record<string, string> = {};
  const label = typeof v?.label === "string" ? v.label.trim() : "";
  if (!label) errors.label = "Give it a name, like “Hot 3”.";
  else if (label.length > 40) errors.label = "Keep the name under 40 characters.";
  const network: ChainNetwork = v?.network === "BEP20" ? "BEP20" : "TRC20";
  // No network means TRON, as the API reads it
  if (v?.network !== undefined && v.network !== "TRC20" && v.network !== "BEP20") errors.network = "Choose TRON or BEP-20.";
  else if (!isAddressOn(network, v?.address))
    errors.address = network === "BEP20" ? "Enter a BEP-20 address: 0x and 40 letters and numbers." : "Enter a Tron address: it starts with T and has 34 characters.";
  if (v?.kind !== "hot" && v?.kind !== "cold") errors.kind = "Choose hot or cold.";
  return errors;
}

/** "T9yD…Xk2p": long enough to compare by eye, short enough for a table. */
export const shortAddress = (address: string) => (address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address);

/** "100.370000" from 100370000 units (6 decimals): what TronLink shows. */
export function unitsToUsdt(units: string): string {
  const n = /^\d+$/.test(units) ? units.padStart(7, "0") : "0000000";
  return `${n.slice(0, -6).replace(/^0+(?=\d)/, "")}.${n.slice(-6)}`;
}
