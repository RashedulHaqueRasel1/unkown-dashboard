import { cache } from "react";
import { universalApi, type ApiResult } from "@/actions/universal-api";
import { isApiConfigured } from "@/lib/api/config";
import { errors } from "@/lib/api/errors";
import { signedInRead } from "@/lib/api/read";
import { auditEntry } from "@/lib/api/schemas/audit";
import { page } from "@/lib/api/schemas/companies";
import { auditExportSearch, auditSearch } from "@/lib/audit/query";
import type { AuditEntry } from "@/types/audit";
import type { ListQuery, Page } from "@/types/shared";

/** Reads for the audit log (A14) and a company's Activity (A15). Server-only. */

const PATHS = { admin: "/admin/audit-log", company: "/company/audit-log" } as const;

/** A14, newest first. */
export const getAuditLog = cache((query: ListQuery): Promise<ApiResult<Page<AuditEntry>>> => signedInRead(`${PATHS.admin}?${auditSearch(query)}`, page(auditEntry)));

/** A15: the signed-in company's entries, or the company an admin acts as. */
export const getCompanyAuditLog = cache((query: ListQuery): Promise<ApiResult<Page<AuditEntry>>> => signedInRead(`${PATHS.company}?${auditSearch(query)}`, page(auditEntry)));

/** The same entries as CSV (rule S14). The API writes the export itself to the audit log. */
export async function exportAuditLog(portal: keyof typeof PATHS, query: ListQuery): Promise<ApiResult<string>> {
  if (!isApiConfigured()) return { ok: false, status: 503, error: errors.notConfigured(), durationMs: 0 };
  const res = await universalApi<string>({ endpoint: `${PATHS[portal]}?${auditExportSearch(query)}`, responseType: "text" });
  return res.ok && typeof res.data !== "string" ? { ...res, data: "" } : res;
}
