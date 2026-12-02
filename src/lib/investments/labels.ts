import type { BadgeTone } from "@/components/ui";
import { formatCents, humanize } from "@/lib/utils/format";
import type { InvestmentStatus, StuckReason } from "@/types/investments";

/** Words and colours for investments and payouts (flow F14). */

export const INVESTMENT_STATUSES: { value: InvestmentStatus; label: string; tone: BadgeTone }[] = [
  { value: "active", label: "Running", tone: "live" },
  { value: "calculating", label: "Calculating", tone: "caution" },
  { value: "paid_out", label: "Paid out", tone: "success" },
  { value: "cancelled", label: "Cancelled", tone: "neutral" },
];

export const investmentStatus = (status: InvestmentStatus) => INVESTMENT_STATUSES.find((s) => s.value === status) ?? INVESTMENT_STATUSES[1];

/** The tabs on Investments. */
export const INVESTMENT_TABS: { value: string | null; label: string }[] = [
  { value: null, label: "All" },
  { value: "active", label: "Running" },
  { value: "calculating", label: "Calculating" },
  { value: "paid_out", label: "Paid out" },
  { value: "cancelled", label: "Cancelled" },
];

/** The tabs on Payouts: the stuck ones first (A99), then the ones paid (A97). */
export const PAYOUT_TABS: { value: string | null; label: string }[] = [
  { value: null, label: "Stuck" },
  { value: "paid_out", label: "Paid out" },
];

export const STUCK_REASONS: Record<StuckReason, { label: string; explain: string }> = {
  data_missing: { label: "Sales data missing", explain: "A sales period has no row. The company was emailed for it." },
  data_flagged: { label: "Sales data flagged", explain: "A row waits for an admin to release it on the Sales data tab." },
  error: { label: "System error", explain: "The payout failed. The details are in the server log; the request id is in the audit log." },
};

const EVENTS: Record<string, string> = {
  invested: "Invested",
  started: "Started",
  calculating: "Calculating the return",
  paid_out: "Paid out",
  renewed: "Renewed",
  cancelled: "Cancelled, money back in the wallet",
};

/** A timeline event as the investor app words it; an unknown one as itself. */
export const eventLabel = (type: string) => EVENTS[type] ?? humanize(type);

/** "+$20.00", "−$15.00" or "$0.00": a profit or a loss. */
export function signedCents(cents: number): string {
  if (cents > 0) return `+${formatCents(cents)}`;
  if (cents < 0) return `−${formatCents(-cents)}`;
  return formatCents(0);
}

/** Whether the profit is a gain, a loss or nothing, for its colour. */
export const profitTone = (cents: number): "success" | "danger" | "neutral" => (cents > 0 ? "success" : cents < 0 ? "danger" : "neutral");
