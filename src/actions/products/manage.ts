"use server";

import { invalid } from "@/lib/api/errors";
import { productAdmin } from "@/lib/api/schemas/products";
import { apiWrite } from "@/lib/api/write";
import { productErrors, toLiveChanges, toProductChanges, type ProductInput } from "@/lib/products/form";
import { isFilled, isToken } from "@/lib/utils/validation";
import type { ProductAdmin } from "@/types/products";
import type { ActionResult } from "@/types/shared";

/**
 * Writing and reviewing products (flow F5; A35 to A38, A40, A41). Company
 * calls go to /company/*; an admin who isn't acting as the company passes the
 * product's `companyId`, sent as Act-As-Company (rule S8).
 */

const path = (id: string) => `/company/products/${encodeURIComponent(id)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This product no longer exists.", status: 404 } });
const as = (companyId?: string) => (companyId && isToken(companyId) ? { actAsCompany: companyId } : {});

/** A35. A new draft: only the name is needed, the rest is filled in on its page. */
export async function createProduct(input: { name: string }): Promise<ActionResult<ProductAdmin>> {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  if (!name) return { ok: false, error: invalid({ name: "Enter the product's name." }) };
  if (name.length > 120) return { ok: false, error: invalid({ name: "Keep the name under 120 characters." }) };
  return apiWrite("/company/products", "POST", { name }, productAdmin);
}

/**
 * A37. Saves the form. While a draft (or sent back), every field; once
 * approved, only what changes at once (description, image, documents,
 * metrics, added risks). Terms on a live product go through a request.
 */
export async function saveProduct(
  id: string,
  input: ProductInput,
  options: { live: boolean; companyId?: string },
): Promise<ActionResult<ProductAdmin>> {
  if (!isToken(id)) return badId();
  const fields = productErrors(input);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(path(id), "PATCH", options.live ? toLiveChanges(input) : toProductChanges(input), productAdmin, as(options.companyId));
}

/** A38. Sends the product for review. The API checks every field and answers 422 with what is missing. */
export async function submitProduct(id: string, companyId?: string): Promise<ActionResult<ProductAdmin>> {
  if (!isToken(id)) return badId();
  return apiWrite(`${path(id)}/submit`, "POST", undefined, productAdmin, as(companyId));
}

/** Takes a product back from review to draft, to change it (A37 `reviewStatus: "draft"`). */
export async function withdrawProduct(id: string, companyId?: string): Promise<ActionResult<ProductAdmin>> {
  if (!isToken(id)) return badId();
  return apiWrite(path(id), "PATCH", { reviewStatus: "draft" }, productAdmin, as(companyId));
}

/** A40. Approves it: the campaign starts as scheduled, or live when `startsAt` is now or past. */
export async function approveProduct(id: string, input: { startsAt: string | null; reason: string }): Promise<ActionResult<ProductAdmin>> {
  if (!isToken(id)) return badId();
  const reason = typeof input?.reason === "string" ? input.reason.trim() : "";
  if (reason.length > 500) return { ok: false, error: invalid({ reason: "Keep the note under 500 characters." }) };
  const body: Record<string, unknown> = {};
  if (input.startsAt) body.startsAt = input.startsAt;
  if (reason) body.reason = reason;
  return apiWrite(`/admin/products/${encodeURIComponent(id)}/approve`, "POST", body, productAdmin);
}

/** A41. Sends it back with comments, each next to its field (or on the whole product). The owner gets an email. */
export async function requestProductChanges(
  id: string,
  comments: { field: string | null; message: string }[],
): Promise<ActionResult<ProductAdmin>> {
  if (!isToken(id)) return badId();
  const clean = (Array.isArray(comments) ? comments : []).map((c) => ({ field: c.field || null, message: typeof c.message === "string" ? c.message.trim() : "" }));
  if (clean.length === 0 || clean.some((c) => !isFilled(c.message))) return { ok: false, error: invalid({ comments: "Write what needs to change for each comment." }) };
  if (clean.some((c) => c.message.length > 1000)) return { ok: false, error: invalid({ comments: "Keep each comment under 1,000 characters." }) };
  return apiWrite(`/admin/products/${encodeURIComponent(id)}/request-changes`, "POST", { comments: clean }, productAdmin);
}
