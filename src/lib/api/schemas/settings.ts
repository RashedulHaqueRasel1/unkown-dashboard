import { boolean, isoDateTime, nullable, object, string, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type { Emergency } from "@/types/settings";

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
