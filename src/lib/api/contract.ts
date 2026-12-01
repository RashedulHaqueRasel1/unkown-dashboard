import type { ApiResult } from "@/actions/universal-api";
import { formatFailure, type Decoder } from "@/lib/api/decode";
import { errors } from "@/lib/api/errors";

/**
 * Checks a successful API response against its decoder. A response that
 * doesn't match the contract becomes a `contract_mismatch` error, so the page
 * shows its error state instead of crashing, and the server log names the
 * endpoint and the field so the backend developer can fix it.
 *
 *   const res = checked(await universalApi({ endpoint: "/wallet/summary" }), walletSummary, "GET /wallet/summary");
 */
export function checked<T>(res: ApiResult<unknown>, decoder: Decoder<T>, label: string): ApiResult<T> {
  if (!res.ok) return res;
  const result = decoder(res.data);
  if (result.ok) return { ...res, data: result.value };
  console.error(`[api contract] ${label} ${formatFailure(result)}`);
  return { ok: false, status: 502, error: errors.contractMismatch(), durationMs: res.durationMs };
}
