"use server";

import { answerError, updateErrors } from "@/lib/content/form";
import { invalid } from "@/lib/api/errors";
import { productUpdate, question } from "@/lib/api/schemas/content";
import { apiWrite, noContent, reasonError } from "@/lib/api/write";
import { isToken } from "@/lib/utils/validation";
import type { ContentKind, ProductUpdate, Question } from "@/types/content";
import type { ActionResult } from "@/types/shared";

/**
 * Updates and answers (flow F9; A63, A65, A66). Both publish at once, no
 * approval. Only an admin hides content; hidden content leaves the investor
 * app but is kept. `companyId` is for an admin who isn't acting as the company.
 */

const as = (companyId?: string) => (companyId && isToken(companyId) ? { actAsCompany: companyId } : {});
const gone = (what: string): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: `This ${what} no longer exists.`, status: 404 } });
const clean = (input: { title: string; body: string }) => ({ title: input.title.trim(), body: input.body.trim() });

/** A63 POST. Investors in the product and people watching it are told. */
export async function postUpdate(productId: string, input: { title: string; body: string }, companyId?: string): Promise<ActionResult<ProductUpdate>> {
  if (!isToken(productId)) return gone("product");
  const fields = updateErrors(input);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`/company/products/${encodeURIComponent(productId)}/updates`, "POST", clean(input), productUpdate, as(companyId));
}

/** A63 PATCH. Investors see "Edited"; the audit log keeps the old text. */
export async function editUpdate(productId: string, updateId: string, input: { title: string; body: string }, companyId?: string): Promise<ActionResult<ProductUpdate>> {
  if (!isToken(productId)) return gone("product");
  if (!isToken(updateId)) return gone("update");
  const fields = updateErrors(input);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`/company/products/${encodeURIComponent(productId)}/updates/${encodeURIComponent(updateId)}`, "PATCH", clean(input), productUpdate, as(companyId));
}

/** A65. Answers a question (POST), or changes the answer (PATCH, shown as "Edited"). The investor who asked is told. */
export async function answerQuestion(questionId: string, input: { body: string; edit: boolean }, companyId?: string): Promise<ActionResult<Question>> {
  if (!isToken(questionId)) return gone("question");
  const error = answerError(input?.body);
  if (error) return { ok: false, error: invalid({ body: error }) };
  return apiWrite(`/company/questions/${encodeURIComponent(questionId)}/answer`, input.edit ? "PATCH" : "POST", { body: input.body.trim() }, question, as(companyId));
}

const KINDS: ContentKind[] = ["update", "question", "answer"];

/** A66. Hides or shows an update, a question or an answer, with a reason for the audit log. */
export async function moderateContent(kind: ContentKind, id: string, input: { hide: boolean; reason: string }): Promise<ActionResult<null>> {
  if (!KINDS.includes(kind) || !isToken(id)) return gone("item");
  const error = reasonError(input?.reason);
  if (error) return { ok: false, error: invalid({ reason: error }) };
  return apiWrite(`/admin/content/${kind}/${encodeURIComponent(id)}/${input.hide ? "hide" : "unhide"}`, "POST", { reason: input.reason.trim() }, noContent);
}
