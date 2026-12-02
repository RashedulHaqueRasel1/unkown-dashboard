import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { page } from "@/lib/api/schemas/companies";
import { depositAdmin, withdrawalAdmin } from "@/lib/api/schemas/money";
import { investorMoneySearch, moneySearch } from "@/lib/money/query";
import type { DepositAdmin, WithdrawalAdmin } from "@/types/money";
import type { ListQuery, Page } from "@/types/shared";

/**
 * Reads for Deposits and Withdrawals (docs/admin/backend-docs/06-wallet-ops.md).
 * Server-only, cached per request.
 */

/** A83, with `total`. */
export const getDeposits = cache((query: ListQuery): Promise<ApiResult<Page<DepositAdmin>>> => signedInRead(`/admin/deposits?${moneySearch(query, "adminStatus")}`, page(depositAdmin)));

/** A84. */
export const getDeposit = cache((id: string): Promise<ApiResult<DepositAdmin>> => signedInRead(`/admin/deposits/${encodeURIComponent(id)}`, depositAdmin));

/** A87, oldest first, with `total`. Without a tab, the ones waiting for review. */
export const getWithdrawals = cache(
  (query: ListQuery): Promise<ApiResult<Page<WithdrawalAdmin>>> => signedInRead(`/admin/withdrawals?${moneySearch(query, "reviewStatus")}`, page(withdrawalAdmin)),
);

/** A88. */
export const getWithdrawal = cache((id: string): Promise<ApiResult<WithdrawalAdmin>> => signedInRead(`/admin/withdrawals/${encodeURIComponent(id)}`, withdrawalAdmin));

/** A83 and A87 for one investor's Wallet tab. */
export const getInvestorDeposits = cache(
  (investorId: string, limit: number): Promise<ApiResult<Page<DepositAdmin>>> => signedInRead(`/admin/deposits?${investorMoneySearch(investorId, limit)}`, page(depositAdmin)),
);
export const getInvestorWithdrawals = cache(
  (investorId: string, limit: number): Promise<ApiResult<Page<WithdrawalAdmin>>> =>
    signedInRead(`/admin/withdrawals?${investorMoneySearch(investorId, limit)}`, page(withdrawalAdmin)),
);
