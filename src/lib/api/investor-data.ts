import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { auditEntry } from "@/lib/api/schemas/audit";
import { page } from "@/lib/api/schemas/companies";
import { actAsSession, device, investorAdmin, investorRow, kycQueueItem, kycReview, note, rejectReason } from "@/lib/api/schemas/investors";
import { listOf } from "@/lib/api/schemas/products";
import { apiSearch } from "@/lib/tables/query";
import type { AuditEntry } from "@/types/audit";
import type { ActAsSession, Device, InvestorAdmin, InvestorRow, KycQueueItem, KycReview, KycStatus, Note, RejectReason } from "@/types/investors";
import type { ListQuery, Page } from "@/types/shared";

/**
 * Reads for the investor and identity-check screens
 * (docs/admin/backend-docs/05-investors-kyc.md). Server-only, cached per request.
 */

const investor = (id: string) => `/admin/investors/${encodeURIComponent(id)}`;

/** A67. Masked phone and email, with `total`. `q` also finds a deposit address or a transaction hash. */
export const getInvestors = cache((query: ListQuery): Promise<ApiResult<Page<InvestorRow>>> => signedInRead(`/admin/investors?${apiSearch(query)}`, page(investorRow)));

/** A68. Full details; the API writes `investor.view` to the audit log. */
export const getInvestor = cache((id: string): Promise<ApiResult<InvestorAdmin>> => signedInRead(investor(id), investorAdmin));

/** A73. */
export const getDevices = cache((id: string): Promise<ApiResult<Device[]>> => signedInRead(`${investor(id)}/devices`, listOf(device)));

/** A74. Newest first. */
export const getNotes = cache((id: string): Promise<ApiResult<Note[]>> => signedInRead(`${investor(id)}/notes`, listOf(note)));

/** A75. Oldest first, waiting by default; the API searches (name, username, mobile, id) and filters (document, country). */
export const getKycQueue = cache(
  (
    status: Exclude<KycStatus, "not_started">,
    cursor: string | null,
    q: string | null = null,
    documentType: string | null = null,
    country: string | null = null,
    limit: number | null = null,
  ): Promise<ApiResult<Page<KycQueueItem>>> => {
    const search = new URLSearchParams({ status });
    if (q) search.set("q", q);
    if (documentType) search.set("documentType", documentType);
    if (country) search.set("country", country);
    if (cursor) search.set("cursor", cursor);
    if (limit) search.set("limit", String(limit));
    return signedInRead(`/admin/kyc?${search}`, page(kycQueueItem));
  },
);

/** A76. Photo links last five minutes; each call is audited (`kyc.view_images`). */
export const getKycReview = cache((investorId: string): Promise<ApiResult<KycReview>> => signedInRead(`/admin/kyc/${encodeURIComponent(investorId)}`, kycReview));

/** The reject reasons, written for the investor, each with the step to redo. */
export const getRejectReasons = cache((): Promise<ApiResult<RejectReason[]>> => signedInRead("/admin/kyc/reject-reasons", listOf(rejectReason)));

/** A82. Open act-as sessions for one investor. */
export const getActAsSessions = cache(
  (investorId: string): Promise<ApiResult<ActAsSession[]>> => signedInRead(`/admin/act-as?investorId=${encodeURIComponent(investorId)}`, listOf(actAsSession)),
);

/** A14, for one investor's Activity tab: entries about them, newest first. */
export const getInvestorActivity = cache(
  (id: string, cursor: string | null): Promise<ApiResult<Page<AuditEntry>>> => {
    const search = new URLSearchParams({ entityType: "investor", entityId: id });
    if (cursor) search.set("cursor", cursor);
    return signedInRead(`/admin/audit-log?${search}`, page(auditEntry));
  },
);
