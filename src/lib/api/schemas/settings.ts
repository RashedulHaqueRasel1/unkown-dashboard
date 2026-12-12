import { array, boolean, integer, isoDateTime, nullable, number, object, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type { Emergency, FeeChange, FeeRates, FeeSettings, NetworkSetting, RuleSettings } from "@/types/settings";

/** Decoders for docs/admin/backend-docs/08-settings-dashboard.md. */

/** A110. */
export const emergency: Decoder<Emergency> = object({
  pauseInvestments: boolean,
  pauseDeposits: boolean,
  pauseWithdrawals: boolean,
  platformNotice: nullable(string),
  changedBy: nullable(actor),
  changedAt: nullable(isoDateTime),
  reason: nullable(string),
});

/** A94, A95. The limits are required: a guessed minimum would mislead whoever edits it. */
export const networkSetting: Decoder<NetworkSetting> = object({
  asset: string,
  network: string,
  depositsOpen: boolean,
  withdrawalsOpen: boolean,
  minDepositCents: integer,
  minWithdrawalCents: integer,
  networkFeeCents: integer,
  confirmationsRequired: withDefault(nullable(integer), null),
  typicalMinutes: withDefault(nullable(integer), null),
  sortOrder: withDefault(integer, 0),
  updatedBy: withDefault(nullable(actor), null),
  updatedAt: withDefault(nullable(isoDateTime), null),
});

const feeRates: Decoder<FeeRates> = object({ transactionFeePercent: number, withdrawalFeePercent: number, effectiveFrom: isoDateTime });

const feeChange: Decoder<FeeChange> = object({
  transactionFeePercent: number,
  withdrawalFeePercent: number,
  effectiveFrom: isoDateTime,
  setBy: withDefault(nullable(actor), null),
  reason: withDefault(nullable(string), null),
});

/** A108. The rates are required: a guessed fee would mislead whoever changes it. A broken history row is left out. */
export const feeSettings: Decoder<FeeSettings> = object({
  // No change saved yet: the API answers with its launch rates and no start date.
  current: object({ transactionFeePercent: number, withdrawalFeePercent: number, effectiveFrom: nullable(isoDateTime) }),
  scheduled: withDefault(nullable(feeRates), null),
  history: withDefault(array(feeChange, { skipInvalid: true }), []),
});

/** A109. Every rule is required, for the same reason. */
export const ruleSettings: Decoder<RuleSettings> = object({
  cancelWindowMinutes: integer,
  addressCoolingOffHours: integer,
  newAddressEveryHours: integer,
  dataLateAfterMinutes: integer,
  unusualValueFactor: number,
  companyPaymentDueDays: integer,
  reserveAlertBelowCents: integer,
});
