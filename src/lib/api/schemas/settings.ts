import { boolean, integer, isoDateTime, nullable, object, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type { Emergency, NetworkSetting } from "@/types/settings";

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
