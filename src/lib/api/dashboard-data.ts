import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { adminDashboard, companyDashboard, inbox } from "@/lib/api/schemas/dashboard";
import type { AdminDashboard, CompanyDashboard, Inbox, InboxType } from "@/types/dashboard";

/** Reads for the Dashboards and the Inbox (A112 to A114). Server-only. */

/** A112. */
export const getAdminDashboard = cache((): Promise<ApiResult<AdminDashboard>> => signedInRead("/admin/dashboard", adminDashboard));

/** A113: everything waiting for an admin, or one type of it. */
export const getInbox = cache((type: InboxType | null, cursor: string | null): Promise<ApiResult<Inbox>> => {
  const search = new URLSearchParams();
  if (type) search.set("type", type);
  if (cursor) search.set("cursor", cursor);
  const query = search.toString();
  return signedInRead(query ? `/admin/inbox?${query}` : "/admin/inbox", inbox);
});

/** A114: the signed-in company's, or the company an admin acts as. */
export const getCompanyDashboard = cache((): Promise<ApiResult<CompanyDashboard>> => signedInRead("/company/dashboard", companyDashboard));
