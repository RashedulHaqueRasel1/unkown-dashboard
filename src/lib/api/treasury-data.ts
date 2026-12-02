import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { page } from "@/lib/api/schemas/companies";
import { companyFunding, ledgerEntry, treasury } from "@/lib/api/schemas/treasury";
import { ledgerSearch } from "@/lib/treasury/query";
import type { ListQuery, Page } from "@/types/shared";
import type { CompanyFunding, LedgerEntry, Treasury } from "@/types/treasury";

/**
 * Reads for Treasury and company funding (docs/admin/backend-docs/09-money-flow.md).
 * Server-only, cached per request.
 */

/** A115. */
export const getTreasury = cache((): Promise<ApiResult<Treasury>> => signedInRead("/admin/treasury", treasury));

/** A116, newest first. */
export const getLedger = cache((query: ListQuery): Promise<ApiResult<Page<LedgerEntry>>> => signedInRead(`/admin/treasury/ledger?${ledgerSearch(query)}`, page(ledgerEntry)));

/** A120. */
export const getCompanyFunding = cache((companyId: string): Promise<ApiResult<CompanyFunding>> => signedInRead(`/admin/companies/${encodeURIComponent(companyId)}/funding`, companyFunding));

/** A124: the signed-in company's own, or the company an admin acts as. */
export const getOwnFunding = cache((): Promise<ApiResult<CompanyFunding>> => signedInRead("/company/funding", companyFunding));
