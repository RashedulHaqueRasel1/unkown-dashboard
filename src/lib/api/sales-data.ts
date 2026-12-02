import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { adminCandles, salesList, unitValueFormula } from "@/lib/api/schemas/sales";
import type { AdminCandle, SalesList, UnitValueFormula } from "@/types/sales";

/**
 * Reads for a product's sales data and unit value
 * (docs/admin/backend-docs/04-sales-content.md, A50, A57, A60). Server-only,
 * wrapped in React `cache`. `companyId` is set for an admin who isn't acting
 * as the company, and goes out as Act-As-Company (rule S8).
 */

const base = (id: string) => `/company/products/${encodeURIComponent(id)}`;
const as = (companyId?: string) => (companyId ? { actAsCompany: companyId } : {});

export type Range = { from: string; to: string; cursor?: string | null };

function rangeSearch(range: Range): string {
  const params = new URLSearchParams({ from: range.from, to: range.to });
  if (range.cursor) params.set("cursor", range.cursor);
  return params.toString();
}

/** A50. Sales rows in the range, newest first, with whether the data is late. */
export const getSales = cache(
  (id: string, from: string, to: string, cursor: string | null, companyId?: string): Promise<ApiResult<SalesList>> =>
    signedInRead(`${base(id)}/sales?${rangeSearch({ from, to, cursor })}`, salesList, as(companyId)),
);

/** A57. The unit value formula, which a company can read but only an admin changes. */
export const getFormula = cache(
  (id: string, companyId?: string): Promise<ApiResult<UnitValueFormula>> => signedInRead(`${base(id)}/unit-value-formula`, unitValueFormula, as(companyId)),
);

/** A60. Candles in the range, with where each came from and whether a payout used it. */
export const getCandles = cache(
  (id: string, from: string, to: string, companyId?: string): Promise<ApiResult<AdminCandle[]>> =>
    signedInRead(`${base(id)}/candles?${rangeSearch({ from, to })}`, adminCandles, as(companyId)),
);
