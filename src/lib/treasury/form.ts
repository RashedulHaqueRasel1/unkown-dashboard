import { isCalendarDate } from "@/lib/api/decode";
import { ASSETS, NETWORKS } from "@/lib/money/labels";
import { parseDollarsToCents } from "@/lib/utils/format";
import { zoneDay } from "@/lib/utils/time";
import type { CompanyReceived, CompanySent, ReserveMove, ReserveMoveKind } from "@/types/treasury";
import { isTxHashOn } from "@/lib/wallet/form";

/**
 * The forms an admin fills to record money moving (flow F19). Every one
 * takes a reason and a fresh code. Pure checks, safe in the browser; the
 * actions check again.
 */

const isAsset = (v: string) => (ASSETS as readonly string[]).includes(v);
const isNetwork = (v: string) => (NETWORKS as readonly string[]).includes(v);
const amountError = (text: string) => {
  const cents = parseDollarsToCents(text);
  return cents === null || cents <= 0 ? "Write an amount in dollars, like 30,000." : null;
};
const longError = (text: string, max: number, what: string) => (text.trim().length > max ? `Keep ${what} under ${max} characters.` : null);
/** A calendar day as midnight UTC: amounts are recorded by day. */
const dayIso = (date: string) => `${date}T00:00:00Z`;
const today = zoneDay;

/** A117 to A119. */
export type ReserveInput = { amount: string; reference: string; reason: string; to: "reserve_fund" | "outside"; network: "TRC20" | "BEP20"; txHash: string };
export const emptyReserve = (): ReserveInput => ({ amount: "", reference: "", reason: "", to: "reserve_fund", network: "TRC20", txHash: "" });

/**
 * With crypto on, adding to the reserve takes the TXID of USDT sent to one
 * of our wallets: the API checks it on the chain and reads the amount there.
 */
export function reserveErrors(input: ReserveInput, byTx = false): Record<string, string> {
  const errors: Record<string, string> = {};
  if (byTx) {
    if (input.network !== "TRC20" && input.network !== "BEP20") errors.network = "Choose TRON or BEP-20.";
    else if (!isTxHashOn(input.network, input.txHash)) errors.txHash = input.network === "BEP20" ? "Paste the BEP-20 transaction ID: 0x and 64 letters and numbers." : "Paste the TRON transaction ID: 64 letters and numbers.";
    return errors;
  }
  const amount = amountError(input.amount);
  if (amount) errors.amount = amount;
  if (!input.reference.trim()) errors.reference = "Write where the money came from or went, like a transfer reference.";
  const long = longError(input.reference, 200, "the reference");
  if (long) errors.reference = long;
  return errors;
}

export const toReserveMove = (kind: ReserveMoveKind, input: ReserveInput, byTx = false): ReserveMove =>
  byTx && kind === "top_up"
    ? { network: input.network, txHash: input.txHash.trim(), reason: input.reason.trim() }
    : {
        amountCents: parseDollarsToCents(input.amount) ?? 0,
        reference: input.reference.trim(),
        reason: input.reason.trim(),
        ...(kind === "revenue_transfer" ? { to: input.to } : {}),
      };

/** A121. */
export type SentInput = { productId: string; amount: string; asset: string; network: string; address: string; txHash: string; sentOn: string; reason: string };
export const emptySent = (now: number): SentInput => ({ productId: "", amount: "", asset: "USDT", network: "TRC20", address: "", txHash: "", sentOn: today(now), reason: "" });

function coinErrors(input: { asset: string; network: string }, errors: Record<string, string>) {
  if (!isAsset(input.asset)) errors.asset = "Choose a coin.";
  if (!isNetwork(input.network)) errors.network = "Choose a network.";
}

function dayError(date: string, now: number): string | null {
  if (!isCalendarDate(date)) return "Choose a date.";
  return date > today(now) ? "This date is in the future." : null;
}

export function sentErrors(input: SentInput, now: number): Record<string, string> {
  const errors: Record<string, string> = {};
  const amount = amountError(input.amount);
  if (amount) errors.amount = amount;
  coinErrors(input, errors);
  if (!input.address.trim()) errors.address = "Write the address the money went to.";
  if (!input.txHash.trim()) errors.txHash = "Write the transaction hash.";
  const day = dayError(input.sentOn, now);
  if (day) errors.sentOn = day;
  return errors;
}

export const toCompanySent = (input: SentInput): CompanySent => ({
  productId: input.productId || null,
  amountCents: parseDollarsToCents(input.amount) ?? 0,
  asset: input.asset,
  network: input.network,
  address: input.address.trim(),
  txHash: input.txHash.trim(),
  sentAt: dayIso(input.sentOn),
  reason: input.reason.trim(),
});

/** A122. A payment made another way has no hash, so it needs a reference. */
export type ReceivedInput = {
  productId: string;
  amount: string;
  periodFrom: string;
  periodTo: string;
  byCrypto: boolean;
  asset: string;
  network: string;
  txHash: string;
  reference: string;
  receivedOn: string;
  reason: string;
};

export const emptyReceived = (now: number, from: Partial<ReceivedInput> = {}): ReceivedInput => ({
  productId: "",
  amount: "",
  periodFrom: "",
  periodTo: "",
  byCrypto: true,
  asset: "USDT",
  network: "TRC20",
  txHash: "",
  reference: "",
  receivedOn: today(now),
  reason: "",
  ...from,
});

export function receivedErrors(input: ReceivedInput, now: number): Record<string, string> {
  const errors: Record<string, string> = {};
  const amount = amountError(input.amount);
  if (amount) errors.amount = amount;
  if (!isCalendarDate(input.periodFrom)) errors.periodFrom = "Choose the first day it pays for.";
  if (!isCalendarDate(input.periodTo)) errors.periodTo = "Choose the last day it pays for.";
  else if (isCalendarDate(input.periodFrom) && input.periodTo < input.periodFrom) errors.periodTo = "The last day can't be before the first.";
  if (input.byCrypto) {
    coinErrors(input, errors);
    if (!input.txHash.trim()) errors.txHash = "Write the transaction hash.";
  } else if (!input.reference.trim()) {
    errors.reference = "Write how it was paid, like a bank reference.";
  }
  const day = dayError(input.receivedOn, now);
  if (day) errors.receivedOn = day;
  return errors;
}

export const toCompanyReceived = (input: ReceivedInput): CompanyReceived => ({
  productId: input.productId || null,
  amountCents: parseDollarsToCents(input.amount) ?? 0,
  periodFrom: dayIso(input.periodFrom),
  periodTo: dayIso(input.periodTo),
  asset: input.byCrypto ? input.asset : null,
  network: input.byCrypto ? input.network : null,
  txHash: input.byCrypto ? input.txHash.trim() : null,
  reference: input.byCrypto ? input.reference.trim() || null : input.reference.trim(),
  receivedAt: dayIso(input.receivedOn),
  reason: input.reason.trim() || null,
});
