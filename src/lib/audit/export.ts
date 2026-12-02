import type { ApiResult } from "@/actions/universal-api";

/** Turning an audit export into a file download. Used by the export routes. */

/** "audit-log-2026-12-03.csv": the UTC day it was made. */
export const exportFileName = (name: string, now: number) => `${name}-${new Date(now).toISOString().slice(0, 10)}.csv`;

/**
 * The download, or a short plain-text page saying why there is none. A
 * refused or missing export is a 404, like any screen the person can't use.
 */
export function csvResponse(res: ApiResult<string>, fileName: string): Response {
  if (res.ok) {
    return new Response(res.data, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  }
  const status = res.status === 401 ? 401 : res.status === 403 || res.status === 404 ? 404 : 502;
  const message = status === 404 ? "This page could not be found." : res.error.message;
  return new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
