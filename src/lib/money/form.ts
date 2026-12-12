import { ASSETS, NETWORKS } from "@/lib/money/labels";
import { formatCents, parseDollarsToCents } from "@/lib/utils/format";
import { isToken } from "@/lib/utils/validation";
import type { BatchResult, DepositMatch } from "@/types/money";

/** Form checks for deposits and withdrawals (A85, A86, A89 to A92). */

export type MatchInput = DepositMatch;

/** A85's form, filled in from an unmatched deposit when there is one. */
export const emptyMatch = (from: Partial<MatchInput> = {}): MatchInput => ({ txHash: "", asset: "", network: "", investorId: "", reason: "", ...from });

/** A transaction hash: 64 hex characters, with `0x` on Ethereum and BNB Smart Chain. */
export const isTxHash = (value: string) => /^(0x)?[0-9a-fA-F]{64}$/.test(value.trim());

export function matchErrors(input: MatchInput): Record<string, string> {
  const fields: Record<string, string> = {};
  if (!isTxHash(input.txHash)) fields.txHash = "Paste the full transaction hash: 64 letters and numbers, maybe starting 0x.";
  if (!(ASSETS as readonly string[]).includes(input.asset)) fields.asset = "Choose the coin.";
  if (!(NETWORKS as readonly string[]).includes(input.network)) fields.network = "Choose the network.";
  if (!isToken(input.investorId.trim())) fields.investorId = "Enter the investor's id, like inv_u_7a21.";
  return fields;
}

export const toMatch = (input: MatchInput): DepositMatch => ({
  txHash: input.txHash.trim(),
  asset: input.asset,
  network: input.network,
  investorId: input.investorId.trim(),
  reason: input.reason.trim(),
});

/** A91: the reason goes to the investor in the `withdrawal_rejected` notification. */
export function investorReasonError(reason: string): string | null {
  const text = reason.trim();
  if (!text) return "Write the reason. The investor reads it.";
  if (text.length > 500) return "Keep it under 500 characters.";
  return null;
}

/** A92: a note for staff, never shown to the investor. */
export function holdNoteError(note: string): string | null {
  const text = note.trim();
  if (!text) return "Write what you're waiting for, for the next admin.";
  if (text.length > 500) return "Keep it under 500 characters.";
  return null;
}

/** The most withdrawals A90 takes at once. */
export const BATCH_MAX = 50;

const WHY_NOT: Record<string, string> = {
  alert_flag: "it has a red warning, so approve it on its own",
  not_awaiting_review: "someone else already decided it",
  investor_frozen: "the investor's account is on hold",
};

/** Approved, but the server didn't send it by itself: why, from `not_sent_<reason>`. */
const NOT_SENT: Record<string, string> = {
  over_limit: "over the auto-send limit",
  no_key: "no payout key on the server",
  no_wallet: "the payout wallet isn't on the Wallet page",
  refused: "the chain refused it",
};

/** What to tell the admin after approving one withdrawal. */
export function approvedMessage(receiveCents: number, send: { sent: true; txHash: string } | { sent: false; message: string } | null): string {
  if (!send) return `Approved. Send ${formatCents(receiveCents)} from the Wallet page.`;
  if (send.sent) return `Approved and sent: ${formatCents(receiveCents)} is on its way (transaction ${send.txHash}). The investor is told once the chain confirms it.`;
  return `Approved, but not sent: ${send.message} Send it from the Wallet page.`;
}

/** "Approved 3. Not approved: wd_2 (it has a red warning…)." after A90. */
export function batchSummary(results: BatchResult[]): string {
  const approved = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  const approvedHead = approved ? `Approved ${approved} ${approved === 1 ? "withdrawal" : "withdrawals"}.` : "Nothing was approved.";
  const notSent = results.filter((r) => r.ok && r.code?.startsWith("not_sent_"));
  const head = notSent.length
    ? `${approvedHead} Not sent by itself, send from the Wallet page: ${notSent.map((r) => `${r.id} (${NOT_SENT[(r.code ?? "").slice(9)] ?? "the server couldn't send it"})`).join(", ")}.`
    : approvedHead;
  if (!failed.length) return head;
  const why = failed.map((r) => `${r.id} (${WHY_NOT[r.code ?? ""] ?? "it couldn't be approved; open it to see why"})`).join(", ");
  return `${head} Not approved: ${why}.`;
}

/**
 * Sending money can't be undone, so the admin types the amount again
 * (plan, section 10, level 3): "1,019.90" or "$1019.90" both count.
 */
export function amountTypedError(typed: string, cents: number): string | null {
  return parseDollarsToCents(typed) === cents ? null : `Type ${formatCents(cents)} to confirm.`;
}

/** "482U 1j3A-62" → "482U1j3A62"; null unless 8 to 12 letters and numbers. Capital and small letters differ. */
export function cleanRefCode(text: string): string | null {
  const code = text.replace(/[\s-]/g, "");
  return /^[0-9A-Za-z]{8,12}$/.test(code) ? code : null;
}

/** "482U1j3A62" → "482U 1j3A 62", as the investor sees it. */
export const formatRefCode = (code: string) => code.replace(/(.{4})(?=.)/g, "$1 ");
