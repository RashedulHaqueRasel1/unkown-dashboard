import { parseMoney } from "@/lib/sales/form";
import { formatCents } from "@/lib/utils/format";
import { isEmail, isFilled } from "@/lib/utils/validation";
import type { InvestorAdmin, InvestorChanges, KycRejection, RedoStep } from "@/types/investors";

/** Checks and conversions for the investor screens (flows F11, F15). */

export type InvestorEditInput = { fullName: string; email: string; phone: string; country: string; reason: string };

export const editInput = (i: Pick<InvestorAdmin, "fullName" | "email" | "phone" | "country">): InvestorEditInput => ({
  fullName: i.fullName,
  email: i.email ?? "",
  phone: i.phone ?? "",
  country: i.country ?? "",
  reason: "",
});

/** A phone number in international form: "+880 1712 345678". */
export const isPhone = (value: string) => /^\+\d[\d\s-]{6,18}\d$/.test(value.trim());

/** A69 field errors, for only the fields that changed. */
export function editErrors(changes: InvestorChanges): Record<string, string> {
  const fields: Record<string, string> = {};
  if (changes.fullName !== undefined && !isFilled(changes.fullName)) fields.fullName = "Enter the investor's full name.";
  if (changes.fullName !== undefined && changes.fullName.trim().length > 120) fields.fullName = "Keep the name under 120 characters.";
  if (changes.email !== undefined && !isEmail(changes.email)) fields.email = "Enter an email address, like name@example.com.";
  if (changes.phone !== undefined && !isPhone(changes.phone)) fields.phone = "Enter the phone number with its country code, like +880 1712 345678.";
  if (changes.country !== undefined && !/^[A-Za-z]{2}$/.test(changes.country.trim())) fields.country = "Choose a country.";
  return fields;
}

/** Only what changed, trimmed, so an untouched phone never ends the investor's sessions. */
export function toInvestorChanges(input: InvestorEditInput, current: Pick<InvestorAdmin, "fullName" | "email" | "phone" | "country">): InvestorChanges {
  const changes: InvestorChanges = {};
  if (input.fullName.trim() !== current.fullName) changes.fullName = input.fullName.trim();
  if (input.email.trim().toLowerCase() !== (current.email ?? "").toLowerCase()) changes.email = input.email.trim().toLowerCase();
  if (input.phone.trim() !== (current.phone ?? "")) changes.phone = input.phone.trim();
  if (input.country.trim().toUpperCase() !== (current.country ?? "")) changes.country = input.country.trim().toUpperCase();
  return changes;
}

/** The investor sees a rejection reason, so it is short and written for them (A78). */
export const REJECT_REASON_MAX = 200;

/** "custom" is the admin's own words; anything else is a code from the list. */
export type RejectInput = { reasonCode: string; reason: string; redoStep: RedoStep | "" };

export const emptyReject = (): RejectInput => ({ reasonCode: "", reason: "", redoStep: "" });

export function rejectErrors(input: RejectInput): Record<string, string> {
  const fields: Record<string, string> = {};
  if (!input.reasonCode) fields.reasonCode = "Choose why, or write your own reason.";
  if (input.reasonCode === "custom") {
    const text = input.reason.trim();
    if (!text) fields.reason = "Write the reason the investor will see.";
    else if (text.length > REJECT_REASON_MAX) fields.reason = `Keep it under ${REJECT_REASON_MAX} characters: the investor reads it on their phone.`;
    if (!input.redoStep) fields.redoStep = "Choose the step the investor does again.";
  }
  return fields;
}

export function toRejection(input: RejectInput): KycRejection {
  return input.reasonCode === "custom"
    ? { reasonCode: null, reason: input.reason.trim(), redoStep: input.redoStep || null }
    : { reasonCode: input.reasonCode, reason: null, redoStep: null };
}

/** A note between admins: 1 to 2,000 characters. */
export function noteError(body: string): string | null {
  const text = body.trim();
  if (!text) return "Write the note.";
  if (text.length > 2000) return "Keep the note under 2,000 characters.";
  return null;
}

export type AdjustInput = { amount: string; confirmAmount: string; reason: string };

export const emptyAdjust = (): AdjustInput => ({ amount: "", confirmAmount: "", reason: "" });

/**
 * A93 field errors. The amount is signed ("-20.00" takes money away), typed
 * twice, and can't take Available below zero.
 */
export function adjustErrors(input: AdjustInput, availableCents: number): Record<string, string> {
  const fields: Record<string, string> = {};
  const amount = parseMoney(input.amount, true);
  if (amount === null || amount === 0) fields.amountCents = "Enter an amount like 50.00 to add, or -20.00 to take away.";
  else if (availableCents + amount < 0) fields.amountCents = `Available is ${formatCents(availableCents)}, so you can take away at most that.`;
  if (amount !== null && amount !== 0 && parseMoney(input.confirmAmount, true) !== amount) fields.confirmAmountCents = "Type the same amount again.";
  return fields;
}

/** "Adds $50.00 to Available: $650.00 becomes $700.00." */
export function adjustSummary(input: AdjustInput, availableCents: number): string | null {
  const amount = parseMoney(input.amount, true);
  if (amount === null || amount === 0) return null;
  const after = availableCents + amount;
  if (after < 0) return null;
  const verb = amount > 0 ? `Adds ${formatCents(amount)} to` : `Takes ${formatCents(-amount)} from`;
  return `${verb} Available: ${formatCents(availableCents)} becomes ${formatCents(after)}.`;
}

/** Signed money for tables: "+$50.00", "−$20.00". */
export const signedCents = (cents: number) => (cents < 0 ? `−${formatCents(-cents)}` : `+${formatCents(cents)}`);

/** Why an account can't be closed yet (A71), or null when it can. */
export function closeBlocker(i: Pick<InvestorAdmin, "wallet" | "portfolio">): string | null {
  if (i.wallet.totalCents !== 0) return `The balance is ${formatCents(i.wallet.totalCents)}. It must be $0.00 first.`;
  if (i.portfolio.investedNowCents !== 0) return "Some investments are still running. They must finish first.";
  return null;
}

/** A device used in the last five minutes shows "Active now", as in the investor app. */
export const ACTIVE_NOW_MS = 5 * 60_000;
export const isActiveNow = (lastActiveAt: string, now: number) => now - Date.parse(lastActiveAt) < ACTIVE_NOW_MS;

/** The A14 action name in words: "investor.freeze" becomes "Freeze". */
export function actionLabel(action: string): string {
  const verb = action.includes(".") ? action.slice(action.indexOf(".") + 1) : action;
  const text = verb.replace(/[._]/g, " ").trim();
  return text ? text[0].toUpperCase() + text.slice(1) : action;
}

/** The check to open after this one: the next waiting after it, else the oldest other one, else none. */
export function nextInQueue(ids: string[], current: string): string | null {
  const others = ids.filter((id) => id !== current);
  if (!others.length) return null;
  const at = ids.indexOf(current);
  return at === -1 ? others[0] : (ids.slice(at + 1).find((id) => id !== current) ?? others[0]);
}
