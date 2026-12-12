import { formatCents, parseDollarsToCents } from "@/lib/utils/format";
import type { NetworkChanges, NetworkSetting } from "@/types/settings";

/** Coin and network settings (flow F16, A94, A95). */

export type NetworkInput = {
  depositsOpen: boolean;
  withdrawalsOpen: boolean;
  minDeposit: string;
  minWithdrawal: string;
  networkFee: string;
  typicalMinutes: string;
  reason: string;
};

const dollars = (cents: number) => (cents / 100).toFixed(2);

export const networkInput = (s: NetworkSetting): NetworkInput => ({
  depositsOpen: s.depositsOpen,
  withdrawalsOpen: s.withdrawalsOpen,
  minDeposit: dollars(s.minDepositCents),
  minWithdrawal: dollars(s.minWithdrawalCents),
  networkFee: dollars(s.networkFeeCents),
  typicalMinutes: s.typicalMinutes === null ? "" : String(s.typicalMinutes),
  reason: "",
});

/** Whole minutes from 1 to a day, or blank for "not said". `undefined` when it isn't a number. */
function minutes(text: string): number | null | undefined {
  const clean = text.trim();
  if (!clean) return null;
  const n = Number(clean);
  return Number.isInteger(n) && n >= 1 && n <= 1440 ? n : undefined;
}

/** Only what changed, so the audit log shows exactly that. Fields that don't parse are left for `networkErrors`. */
export function toNetworkChanges(input: NetworkInput, current: NetworkSetting): NetworkChanges {
  const changes: NetworkChanges = {};
  if (input.depositsOpen !== current.depositsOpen) changes.depositsOpen = input.depositsOpen;
  if (input.withdrawalsOpen !== current.withdrawalsOpen) changes.withdrawalsOpen = input.withdrawalsOpen;
  const minDeposit = parseDollarsToCents(input.minDeposit);
  if (minDeposit !== null && minDeposit !== current.minDepositCents) changes.minDepositCents = minDeposit;
  const minWithdrawal = parseDollarsToCents(input.minWithdrawal);
  if (minWithdrawal !== null && minWithdrawal !== current.minWithdrawalCents) changes.minWithdrawalCents = minWithdrawal;
  const fee = parseDollarsToCents(input.networkFee);
  if (fee !== null && fee !== current.networkFeeCents) changes.networkFeeCents = fee;
  const typical = minutes(input.typicalMinutes);
  if (typical !== undefined && typical !== current.typicalMinutes) changes.typicalMinutes = typical;
  return changes;
}

export function networkErrors(input: NetworkInput): Record<string, string> {
  const fields: Record<string, string> = {};
  const minDeposit = parseDollarsToCents(input.minDeposit);
  if (minDeposit === null || minDeposit === 0) fields.minDepositCents = "Enter an amount like 0.10 or 20.00.";
  const minWithdrawal = parseDollarsToCents(input.minWithdrawal);
  if (minWithdrawal === null || minWithdrawal === 0) fields.minWithdrawalCents = "Enter an amount like 0.10 or 20.00.";
  if (parseDollarsToCents(input.networkFee) === null) fields.networkFeeCents = "Enter an amount like 1.00, or 0.00.";
  if (minutes(input.typicalMinutes) === undefined) fields.typicalMinutes = "Whole minutes, from 1 to 1440, or leave it blank.";
  return fields;
}

/** Closing a pair asks for a code (A95), and investors see it as paused at once. */
export const closesPair = (changes: NetworkChanges) => changes.depositsOpen === false || changes.withdrawalsOpen === false;

/** "Deposits open · withdrawals paused". */
export function openText(s: Pick<NetworkSetting, "depositsOpen" | "withdrawalsOpen">): string {
  if (s.depositsOpen && s.withdrawalsOpen) return "Open";
  if (!s.depositsOpen && !s.withdrawalsOpen) return "Paused";
  return s.depositsOpen ? "Withdrawals paused" : "Deposits paused";
}

/** "Min $20.00 in, $20.00 out · fee $1.00". */
export const limitsText = (s: NetworkSetting) =>
  `Min ${formatCents(s.minDepositCents)} in, ${formatCents(s.minWithdrawalCents)} out · network fee ${formatCents(s.networkFeeCents)}`;
