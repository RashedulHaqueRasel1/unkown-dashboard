import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { listOf } from "@/lib/api/schemas/products";
import { emergency, feeSettings, networkSetting, ruleSettings } from "@/lib/api/schemas/settings";
import type { Emergency, FeeSettings, NetworkSetting, RuleSettings } from "@/types/settings";

/** Reads for the Settings screen (docs/admin/backend-docs/08-settings-dashboard.md). Server-only. */

/** A110. The emergency switches. */
export const getEmergency = cache((): Promise<ApiResult<Emergency>> => signedInRead("/admin/emergency", emergency));

/** A94. Every coin and network, in the order investors see them. */
export const getNetworks = cache(
  async (): Promise<ApiResult<NetworkSetting[]>> => {
    const res = await signedInRead("/admin/settings/networks", listOf(networkSetting));
    return res.ok ? { ...res, data: [...res.data].sort((a, b) => a.sortOrder - b.sortOrder) } : res;
  },
);

/** A108. The fee rates now, any change waiting to start, and the history. */
export const getFees = cache((): Promise<ApiResult<FeeSettings>> => signedInRead("/admin/settings/fees", feeSettings));

/** A109. */
export const getRules = cache((): Promise<ApiResult<RuleSettings>> => signedInRead("/admin/settings/rules", ruleSettings));
