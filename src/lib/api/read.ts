import { universalApi, type ApiResult } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import type { Decoder } from "@/lib/api/decode";
import { errors } from "@/lib/api/errors";

/**
 * A signed-in GET, checked against its decoder. Without an API it answers
 * "not connected", so the screen shows its error state and never sample data.
 */
export async function signedInRead<T>(endpoint: string, decode: Decoder<T>, options: { actAsCompany?: string } = {}): Promise<ApiResult<T>> {
  if (!isApiConfigured()) return { ok: false, status: 503, error: errors.notConfigured(), durationMs: 0 };
  const label = `GET ${endpoint.split("?")[0]}`;
  return checked(await universalApi({ endpoint, ...options }), decode, label);
}
