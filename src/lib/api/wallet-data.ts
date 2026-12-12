import { cache } from "react";
import { universalApi, type ApiResult } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { readWalletToken } from "@/lib/api/cookies";
import { errors } from "@/lib/api/errors";
import { walletOverview } from "@/lib/api/schemas/wallet";
import { explain } from "@/lib/api/write";
import type { WalletOverview } from "@/types/wallet";

/**
 * The Wallet page's read (`GET /admin/treasury-wallets`). Without the
 * 10-minute unlock it answers `wallet_locked` without calling the API, and the
 * page asks for the authenticator code.
 */
export const getWalletOverview = cache(async (): Promise<ApiResult<WalletOverview>> => {
  if (!isApiConfigured()) return { ok: false, status: 503, error: errors.notConfigured(), durationMs: 0 };
  const walletToken = await readWalletToken();
  if (!walletToken) return { ok: false, status: 403, error: explain({ code: "wallet_locked", message: "", status: 403 }), durationMs: 0 };
  const res = checked(await universalApi({ endpoint: "/admin/treasury-wallets", walletToken }), walletOverview, "GET /admin/treasury-wallets");
  return res.ok ? res : { ...res, error: explain(res.error) };
});
