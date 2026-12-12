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

/** A108. The two fee rates, as percentages (2.5 is 2.5%), and when they start. */
export type FeeRates = { transactionFeePercent: number; withdrawalFeePercent: number; effectiveFrom: string };

/** A past or current fee change, with who made it and why. */
export type FeeChange = FeeRates & { setBy: Actor | null; reason: string | null };

/** The rates in force. `effectiveFrom` is null while the platform still runs on its launch defaults (no change saved yet). */
export type CurrentFees = Omit<FeeRates, "effectiveFrom"> & { effectiveFrom: string | null };

/** A108. The rates now, a change waiting for its start, and every change so far. */
export type FeeSettings = { current: CurrentFees; scheduled: FeeRates | null; history: FeeChange[] };

/** A109. Platform rules: each one applies to what starts after the change. */
export type RuleSettings = {
  cancelWindowMinutes: number;
  addressCoolingOffHours: number;
  newAddressEveryHours: number;
  dataLateAfterMinutes: number;
  unusualValueFactor: number;
  companyPaymentDueDays: number;
  reserveAlertBelowCents: number;
};

export type RuleKey = keyof RuleSettings;
