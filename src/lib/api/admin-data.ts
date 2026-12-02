import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { staffUser } from "@/lib/api/schemas/auth";
import { page } from "@/lib/api/schemas/companies";
import { apiSearch } from "@/lib/tables/query";
import type { StaffUser } from "@/types/auth";
import type { ListQuery, Page } from "@/types/shared";

/** Reads for the Admins screen (A10). Server-only, cached per request. */

/** A10. Paged, filtered by status. */
export const getAdmins = cache((query: ListQuery): Promise<ApiResult<Page<StaffUser>>> => signedInRead(`/admin/admins?${apiSearch(query)}`, page(staffUser)));
