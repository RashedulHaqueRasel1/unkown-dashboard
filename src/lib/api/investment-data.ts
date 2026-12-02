import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { page } from "@/lib/api/schemas/companies";
import { investmentAdmin, investmentDetail, stuckPayout } from "@/lib/api/schemas/investments";
import { investmentSearch, investorInvestmentSearch } from "@/lib/investments/query";
import type { InvestmentAdmin, InvestmentDetail, StuckPayout } from "@/types/investments";
import type { ListQuery, Page } from "@/types/shared";

/**
 * Reads for Investments and Payouts (docs/admin/backend-docs/07-investments-payouts.md).
 * Server-only, cached per request.
 */

/** A97, with `total`. */
export const getInvestments = cache((query: ListQuery): Promise<ApiResult<Page<InvestmentAdmin>>> => signedInRead(`/admin/investments?${investmentSearch(query)}`, page(investmentAdmin)));

/** A98, with the timeline. */
export const getInvestment = cache((id: string): Promise<ApiResult<InvestmentDetail>> => signedInRead(`/admin/investments/${encodeURIComponent(id)}`, investmentDetail));

/** A99. */
export const getStuckPayouts = cache(
  (cursor: string | null): Promise<ApiResult<Page<StuckPayout>>> => signedInRead(`/admin/payouts/stuck${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`, page(stuckPayout)),
);

/** A97 for one investor's Investments tab. */
export const getInvestorInvestments = cache(
  (investorId: string, limit: number): Promise<ApiResult<Page<InvestmentAdmin>>> => signedInRead(`/admin/investments?${investorInvestmentSearch(investorId, limit)}`, page(investmentAdmin)),
);
