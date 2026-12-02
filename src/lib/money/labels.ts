import type { BadgeTone } from "@/components/ui";
import type { DepositStatus, ReviewStatus, WithdrawalFlag } from "@/types/money";

/** Words and colours for deposits and withdrawals (flows F12, F13). */

export const ASSETS = ["USDT", "USDC"] as const;
export const NETWORKS = ["TRC20", "ERC20", "BEP20"] as const;

const NETWORK_NAMES: Record<string, string> = { TRC20: "Tron (TRC-20)", ERC20: "Ethereum (ERC-20)", BEP20: "BNB Smart Chain (BEP-20)" };

/** "Tron (TRC-20)"; an unknown network shows as itself. */
export const networkName = (network: string) => NETWORK_NAMES[network] ?? network;

/** "USDT on Tron (TRC-20)". */
export const coinOn = (asset: string, network: string) => `${asset} on ${networkName(network)}`;

export const DEPOSIT_STATUSES: { value: DepositStatus; label: string; tone: BadgeTone }[] = [
  { value: "confirming", label: "Confirming", tone: "caution" },
  { value: "credited", label: "Credited", tone: "success" },
  { value: "below_minimum", label: "Below minimum, not credited", tone: "neutral" },
  { value: "wrong_network", label: "Wrong network, not recovered", tone: "neutral" },
  { value: "duplicate", label: "Duplicate", tone: "neutral" },
  { value: "reversed", label: "Reversed", tone: "danger" },
  { value: "unmatched", label: "No investor found", tone: "danger" },
];

export const depositStatus = (status: DepositStatus) => DEPOSIT_STATUSES.find((s) => s.value === status) ?? DEPOSIT_STATUSES[0];

/** The tabs on Deposits: "stuck" is confirming for over an hour (A83 `stuck=true`). */
export const DEPOSIT_TABS: { value: string | null; label: string }[] = [
  { value: null, label: "All" },
  { value: "stuck", label: "Stuck over 1h" },
  { value: "unmatched", label: "No investor found" },
  { value: "confirming", label: "Confirming" },
  { value: "credited", label: "Credited" },
  { value: "below_minimum", label: "Below minimum" },
  { value: "wrong_network", label: "Wrong network" },
  { value: "reversed", label: "Reversed" },
  { value: "duplicate", label: "Duplicate" },
];

export const REVIEW_STATUSES: { value: ReviewStatus; label: string; tone: BadgeTone }[] = [
  { value: "awaiting_review", label: "Waiting for review", tone: "caution" },
  { value: "on_hold", label: "On hold", tone: "caution" },
  { value: "approved", label: "Approved, sending", tone: "live" },
  { value: "sent", label: "Sent", tone: "live" },
  { value: "completed", label: "Completed", tone: "success" },
  { value: "rejected", label: "Rejected", tone: "neutral" },
  { value: "failed", label: "Failed", tone: "danger" },
];

export const reviewStatus = (status: ReviewStatus) => REVIEW_STATUSES.find((s) => s.value === status) ?? REVIEW_STATUSES[0];

/** The tabs on Withdrawals: waiting first and by default, since that's the work. */
export const WITHDRAWAL_TABS: { value: string | null; label: string }[] = [
  { value: null, label: "Waiting" },
  { value: "on_hold", label: "On hold" },
  { value: "approved", label: "Approved" },
  { value: "sent", label: "Sent" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "failed", label: "Failed" },
  { value: "all", label: "All" },
];

/** Every withdrawal is checked by hand, so the queue warns early: amber after 1 hour, red after 6. */
export function withdrawalWaitTone(createdAt: string, now: number): BadgeTone {
  const hours = (now - Date.parse(createdAt)) / 3_600_000;
  if (hours > 6) return "danger";
  if (hours > 1) return "caution";
  return "neutral";
}

export const flagTone = (flag: WithdrawalFlag): BadgeTone => (flag.level === "alert" ? "danger" : "caution");

/** Whether a withdrawal can go in "Approve selected": waiting, with no warnings at all (plan F13). */
export const canApproveInBatch = (w: { reviewStatus: ReviewStatus; flags: WithdrawalFlag[] }) => w.reviewStatus === "awaiting_review" && w.flags.length === 0;

/** "TXYZ12…mn34": long addresses and hashes, shortened for tables. The full value is in the title. */
export function shorten(value: string, keep = 6): string {
  return value.length <= keep * 2 + 1 ? value : `${value.slice(0, keep)}…${value.slice(-keep)}`;
}
