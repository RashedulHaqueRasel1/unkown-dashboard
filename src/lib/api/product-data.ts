import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { page } from "@/lib/api/schemas/companies";
import { changeRequest, listOf, productAdmin } from "@/lib/api/schemas/products";
import { apiSearch } from "@/lib/tables/query";
import type { ChangeRequest, ProductAdmin } from "@/types/products";
import type { ListQuery, Page } from "@/types/shared";

/**
 * Reads for products, campaigns, and requests
 * (docs/admin/backend-docs/03-products-campaigns.md). Server-only, and
 * wrapped in React `cache` like the other reads.
 */

const segment = (id: string) => encodeURIComponent(id);

/** Which status a product list filters on: the admin's Products screen by review, Campaigns by campaign. */
export type ProductFilter = "reviewStatus" | "campaignStatus";

/** A39. Every company's products for the admin, with `total`. `status` goes out as the `filter` parameter. */
export const getAdminProducts = cache((query: ListQuery, filter: ProductFilter): Promise<ApiResult<Page<ProductAdmin>>> => {
  const { status, ...rest } = query;
  const params = new URLSearchParams(apiSearch({ ...rest, status: null }));
  if (status) params.set(filter, status);
  return signedInRead(`/admin/products?${params}`, page(productAdmin));
});

/** A34. The company's own products: the signed-in company's, or the one an admin acts as. */
export const getCompanyProducts = cache((): Promise<ApiResult<ProductAdmin[]>> => signedInRead("/company/products", listOf(productAdmin)));

/**
 * A36. One product. An admin who isn't acting as the company reads it as
 * that company (rule S8), so `companyId` comes from the link they followed.
 */
export const getProduct = cache(
  (id: string, companyId?: string): Promise<ApiResult<ProductAdmin>> =>
    signedInRead(`/company/products/${segment(id)}`, productAdmin, companyId ? { actAsCompany: companyId } : {}),
);

/** A45. The company's requests, newest first. */
export const getCompanyRequests = cache(
  (status?: string): Promise<ApiResult<ChangeRequest[]>> =>
    signedInRead(`/company/requests${status ? `?status=${encodeURIComponent(status)}` : ""}`, listOf(changeRequest)),
);

/** A46. Requests for the admin, oldest pending first, with `total`. */
export const getAdminRequests = cache(
  (filters: { status?: string; companyId?: string }): Promise<ApiResult<Page<ChangeRequest>>> => {
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.companyId) params.set("companyId", filters.companyId);
    params.set("limit", "100");
    return signedInRead(`/admin/requests?${params}`, page(changeRequest));
  },
);
