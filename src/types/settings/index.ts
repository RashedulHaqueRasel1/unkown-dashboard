import type { Actor } from "@/types/audit";

/** Platform settings (docs/admin/backend-docs/08-settings-dashboard.md). */

/** A110. The emergency switches (flow F7). */
export type Emergency = {
  pauseInvestments: boolean;
  pauseDeposits: boolean;
  pauseWithdrawals: boolean;
  /** Shown at the top of every investor screen while set. */
  platformNotice: string | null;
  changedBy: Actor | null;
  changedAt: string | null;
  reason: string | null;
};

export type EmergencySwitch = "pauseInvestments" | "pauseDeposits" | "pauseWithdrawals";
