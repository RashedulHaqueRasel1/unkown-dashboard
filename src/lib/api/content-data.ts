import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { productUpdate, question } from "@/lib/api/schemas/content";
import { listOf } from "@/lib/api/schemas/products";
import type { ProductUpdate, Question } from "@/types/content";

/**
 * Reads for updates and questions (docs/admin/backend-docs/04-sales-content.md,
 * A63, A64). `companyId` is set for an admin who isn't acting as the company.
 */

const as = (companyId?: string) => (companyId ? { actAsCompany: companyId } : {});

/** A63. A product's updates, newest first, hidden ones included (marked). */
export const getUpdates = cache(
  (productId: string, companyId?: string): Promise<ApiResult<ProductUpdate[]>> =>
    signedInRead(`/company/products/${encodeURIComponent(productId)}/updates`, listOf(productUpdate), as(companyId)),
);

/** Which questions to list: waiting for an answer, answered, or all. */
export type QuestionFilter = "unanswered" | "answered" | null;

/** A64. Questions on the company's products, unanswered first, then oldest first. */
export const getQuestions = cache(
  (filters: { status: QuestionFilter; productId?: string }, companyId?: string): Promise<ApiResult<Question[]>> => {
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.productId) params.set("productId", filters.productId);
    const search = params.toString();
    return signedInRead(`/company/questions${search ? `?${search}` : ""}`, listOf(question), as(companyId));
  },
);
