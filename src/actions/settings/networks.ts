"use server";

import { invalid } from "@/lib/api/errors";
import { networkSetting } from "@/lib/api/schemas/settings";
import { apiWrite, reasonError } from "@/lib/api/write";
import { ASSETS, NETWORKS } from "@/lib/money/labels";
import { networkErrors, toNetworkChanges, type NetworkInput } from "@/lib/settings/networks";
import type { NetworkSetting } from "@/types/settings";
import type { ActionResult } from "@/types/shared";

/**
 * A95. Changes one coin on one network; the investor app's deposit and
 * withdraw screens reflect it at once. Closing a pair asks for a code.
 */
export async function updateNetwork(current: NetworkSetting, input: NetworkInput): Promise<ActionResult<NetworkSetting>> {
  if (!(ASSETS as readonly string[]).includes(current?.asset) || !(NETWORKS as readonly string[]).includes(current?.network)) {
    return { ok: false, error: { code: "not_found", message: "This coin and network no longer exist.", status: 404 } };
  }
  const fields = networkErrors(input);
  const why = reasonError(input?.reason);
  if (why) fields.reason = why;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  const changes = toNetworkChanges(input, current);
  if (!Object.keys(changes).length) return { ok: false, error: { code: "validation_failed", message: "Nothing has changed yet.", status: 422 } };
  const endpoint = `/admin/settings/networks/${encodeURIComponent(current.asset)}/${encodeURIComponent(current.network)}`;
  return apiWrite(endpoint, "PUT", { ...changes, reason: input.reason.trim() }, networkSetting, { stepUp: true });
}
