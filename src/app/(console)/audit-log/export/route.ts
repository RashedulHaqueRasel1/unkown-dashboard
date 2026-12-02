import type { NextRequest } from "next/server";
import { exportAuditLog } from "@/lib/api/audit-data";
import { csvResponse, exportFileName } from "@/lib/audit/export";
import { AUDIT_QUERY } from "@/lib/audit/query";
import { parseListQuery } from "@/lib/tables/query";

/** "Download CSV" on Audit log: the entries the filters show, every page (A14, rule S14). The API checks the permission. */
export async function GET(request: NextRequest) {
  const query = parseListQuery(Object.fromEntries(request.nextUrl.searchParams), AUDIT_QUERY);
  return csvResponse(await exportAuditLog("admin", query), exportFileName("audit-log", Date.now()));
}
