import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { application, applicationDetail, companyAdmin, companyProfile, page, teamList } from "@/lib/api/schemas/companies";
import { apiSearch } from "@/lib/tables/query";
import type { Application, ApplicationDetail, CompanyAdmin, CompanyProfile, TeamMember } from "@/types/companies";
import type { ListQuery, Page } from "@/types/shared";

/**
 * Reads for the company screens (docs/admin/backend-docs/02-companies.md).
 * Server-only. Wrapped in React `cache`, so a layout and its page share one
 * call per request.
 */

const segment = (id: string) => encodeURIComponent(id);

/** A16. Applications for the admin, with `total`. */
export const getApplications = cache(
  (query: ListQuery): Promise<ApiResult<Page<Application>>> => signedInRead(`/admin/applications?${apiSearch(query)}`, page(application)),
);

/** A17. One application with its possible duplicates. */
export const getApplication = cache((id: string): Promise<ApiResult<ApplicationDetail>> => signedInRead(`/admin/applications/${segment(id)}`, applicationDetail));

/** A22. Companies for the admin, with `total`. */
export const getCompanies = cache(
  (query: ListQuery): Promise<ApiResult<Page<CompanyAdmin>>> => signedInRead(`/admin/companies?${apiSearch(query)}`, page(companyAdmin)),
);

/** A24. One company, admin view. */
export const getCompany = cache((id: string): Promise<ApiResult<CompanyAdmin>> => signedInRead(`/admin/companies/${segment(id)}`, companyAdmin));

/** A28. The company's own profile: the signed-in company user's, or the company an admin is acting as. */
export const getCompanyProfile = cache((): Promise<ApiResult<CompanyProfile>> => signedInRead("/company/profile", companyProfile));

/**
 * A30. The team. With `companyId`, an admin reads another company's team
 * without acting as it (the company page); without it, the signed-in company's
 * or the acting-as company's.
 */
export const getTeam = cache(
  (companyId?: string): Promise<ApiResult<TeamMember[]>> => signedInRead("/company/team", teamList, companyId ? { actAsCompany: companyId } : {}),
);
