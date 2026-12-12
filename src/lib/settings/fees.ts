import { isCalendarDate } from "@/lib/api/decode";
import { zoneDay, zoneDayStart } from "@/lib/utils/time";
import type { CurrentFees } from "@/types/settings";

/**
 * Settings → Fees (flow F16, A108). A new rate applies only to investments
 * and withdrawals started after it begins; a later start becomes the
 * "scheduled" change. Pure checks, safe in the browser; the action checks again.
 */

export const FEE_MAX = 50;

export const FEES: { key: "transactionFeePercent" | "withdrawalFeePercent"; label: string; explain: string }[] = [
  { key: "transactionFeePercent", label: "Transaction fee", explain: "Of the profit, when an investment pays out with a profit." },
  { key: "withdrawalFeePercent", label: "Withdrawal fee", explain: "Of the profit part of a withdrawal. The network fee is set per coin." },
];

export type FeeInput = {
  transactionFeePercent: string;
  withdrawalFeePercent: string;
  /** Now, or from 00:00 Bangladesh time on `startDate`. */
  starts: "now" | "later";
  startDate: string;
  reason: string;
};

const day = zoneDay;

/** The form, filled with the rates now and starting tomorrow. */
export const feeInput = (current: CurrentFees, now: number): FeeInput => ({
  transactionFeePercent: String(current.transactionFeePercent),
  withdrawalFeePercent: String(current.withdrawalFeePercent),
  starts: "later",
  startDate: day(now, 1),
  reason: "",
});

/** 2.5 from "2.5" or "2.5%": 0 to 50, up to two decimals. Null when it isn't one. */
export function parseRate(text: string): number | null {
  const clean = text.replace(/[%\s]/g, "");
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(clean)) return null;
  const rate = Number(clean);
  return rate <= FEE_MAX ? rate : null;
}

/** "2.5%". */
export const formatPercent = (rate: number) => `${rate}%`;

/** When the change starts, as the API takes it. */
export const startsAt = (input: Pick<FeeInput, "starts" | "startDate">, now: number) =>
  input.starts === "now" ? new Date(now).toISOString() : zoneDayStart(input.startDate);

export function feeErrors(input: FeeInput, current: CurrentFees, now: number): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const { key } of FEES) if (parseRate(input[key]) === null) errors[key] = `Write a rate from 0 to ${FEE_MAX}, like 2.5.`;
  if (input.starts === "later") {
    if (!isCalendarDate(input.startDate)) errors.startDate = "Choose the day it starts.";
    else if (input.startDate <= day(now)) errors.startDate = "Choose a day after today. A change starts at 00:00 Bangladesh time.";
  }
  const same = FEES.every(({ key }) => parseRate(input[key]) === current[key]);
  if (same && input.starts === "now" && !errors.transactionFeePercent && !errors.withdrawalFeePercent) {
    errors.transactionFeePercent = "These are the rates now. Change at least one.";
  }
  return errors;
}

/** A108's body. */
export const toFeeChange = (input: FeeInput, now: number) => ({
  transactionFeePercent: parseRate(input.transactionFeePercent) ?? 0,
  withdrawalFeePercent: parseRate(input.withdrawalFeePercent) ?? 0,
  effectiveFrom: startsAt(input, now),
  reason: input.reason.trim(),
});
