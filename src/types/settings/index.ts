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

/** A94. One coin on one network: whether investors can deposit or withdraw on it, and its limits. */
export type NetworkSetting = {
  asset: string;
  network: string;
  depositsOpen: boolean;
  withdrawalsOpen: boolean;
  minDepositCents: number;
  minWithdrawalCents: number;
  /** The blockchain fee the investor pays on a withdrawal (decided: always the investor's). */
  networkFeeCents: number;
  confirmationsRequired: number | null;
  typicalMinutes: number | null;
  sortOrder: number;
  updatedBy: Actor | null;
  updatedAt: string | null;
};

/** A95. Only the fields that changed. */
export type NetworkChanges = Partial<Pick<NetworkSetting, "depositsOpen" | "withdrawalsOpen" | "minDepositCents" | "minWithdrawalCents" | "networkFeeCents" | "typicalMinutes">>;
