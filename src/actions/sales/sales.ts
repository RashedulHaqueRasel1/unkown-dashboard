"use server";

import { invalid } from "@/lib/api/errors";
import { changeRequest } from "@/lib/api/schemas/products";
import { salesImport, salesRow, settlementPreview } from "@/lib/api/schemas/sales";
import { apiWrite, reasonError } from "@/lib/api/write";
import { csvFileError, salesErrors, toSalesValues, type SalesInput } from "@/lib/sales/form";
import { isAligned } from "@/lib/sales/period";
import { either, map, type Decoder } from "@/lib/api/decode";
import { isToken } from "@/lib/utils/validation";
import type { ActionResult } from "@/types/shared";
import type { SalesImport, SalesInterval, SalesRow, SettlementPreview } from "@/types/sales";
import type { ChangeRequest } from "@/types/products";

/**
 * Sales data (flows F8, F8a; A51 to A56). Data from a company publishes at
 * once, no approval. A period a payout used is locked: it changes only
 * through a correction, which an owner asks for and an admin applies.
 * `companyId` is the product's company, for an admin who isn't acting as it.
 */

const path = (id: string) => `/company/products/${encodeURIComponent(id)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This product no longer exists.", status: 404 } });
const as = (companyId?: string) => (companyId && isToken(companyId) ? { actAsCompany: companyId } : {});
const isInterval = (v: unknown): v is SalesInterval => v === "1h" || v === "1d";

/** A51. Creates or replaces one period. The period comes from the form, already turned into its ISO start. */
export async function saveSales(
  id: string,
  input: { period: string; values: SalesInput; interval: SalesInterval },
  companyId?: string,
): Promise<ActionResult<SalesRow>> {
  if (!isToken(id)) return badId();
  if (!isInterval(input?.interval)) return { ok: false, error: invalid({ period: "This product has no sales interval yet." }) };
  const fields = salesErrors(input.values ?? ({} as SalesInput), input.interval, { now: Date.now(), needsPeriod: false });
  if (typeof input.period !== "string" || !isAligned(input.period, input.interval)) fields.period = input.interval === "1d" ? "Choose a day." : "Choose a day and an hour.";
  else if (Date.parse(input.period) + (input.interval === "1d" ? 86_400_000 : 3_600_000) > Date.now()) fields.period = "This period hasn't ended yet.";
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`${path(id)}/sales/${encodeURIComponent(input.period)}`, "PUT", toSalesValues(input.values), salesRow, as(companyId));
}

/** A52. Uploads a CSV for a preview; nothing is saved yet. */
export async function importSales(id: string, form: FormData, companyId?: string): Promise<ActionResult<SalesImport>> {
  if (!isToken(id)) return badId();
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, error: invalid({ file: "Choose a CSV file." }) };
  const error = csvFileError({ name: file.name, type: file.type, size: file.size });
  if (error) return { ok: false, error: invalid({ file: error }) };
  const body = new FormData();
  body.set("file", file, file.name);
  return apiWrite(`${path(id)}/sales/import`, "POST", body, salesImport, as(companyId));
}

/** A53. Saves every row of the preview that isn't an error, as one change. */
export async function commitImport(id: string, importId: string, companyId?: string): Promise<ActionResult<SalesImport>> {
  if (!isToken(id)) return badId();
  if (!isToken(importId)) return { ok: false, error: { code: "import_expired", message: "Upload the file again.", status: 410 } };
  return apiWrite(`${path(id)}/sales/import/${encodeURIComponent(importId)}/commit`, "POST", undefined, salesImport, as(companyId));
}

/** A54. An admin releases a flagged row: it keeps its numbers and flag, and waiting payouts can use it. */
export async function releaseSales(id: string, period: string, reason: string): Promise<ActionResult<SalesRow>> {
  if (!isToken(id) || !isToken(period)) return badId();
  const error = reasonError(reason);
  if (error) return { ok: false, error: invalid({ reason: error }) };
  return apiWrite(`/admin/products/${encodeURIComponent(id)}/sales/${encodeURIComponent(period)}/release`, "POST", { reason: reason.trim() }, salesRow);
}

/** What a correction answers: a request (an owner), or the row applied at once (an admin acting as the company). */
export type CorrectionResult = { kind: "request"; request: ChangeRequest } | { kind: "applied"; row: SalesRow | null };

const correctionResult: Decoder<CorrectionResult> = either(
  map(changeRequest, (request) => ({ kind: "request" as const, request })),
  // 04 says only "the result" for an admin, so a row is read when it comes, and anything else still counts as done.
  (input, p) => {
    const row = salesRow(input, p);
    return { ok: true, value: { kind: "applied" as const, row: row.ok ? row.value : null } };
  },
);

type CorrectionInput = { period: string; values: SalesInput; reason: string; interval: SalesInterval };

function correctionBody(input: CorrectionInput): { fields: Record<string, string>; body: Record<string, unknown> | null } {
  if (!isInterval(input?.interval)) return { fields: { period: "This product has no sales interval yet." }, body: null };
  const fields = salesErrors(input.values ?? ({} as SalesInput), input.interval, { now: Date.now(), needsPeriod: false });
  if (typeof input.period !== "string" || !isAligned(input.period, input.interval)) fields.period = "Choose the period to correct.";
  const reason = reasonError(input.reason);
  if (reason) fields.reason = reason;
  if (Object.keys(fields).length) return { fields, body: null };
  const v = toSalesValues(input.values);
  return {
    fields,
    body: { type: "correction", changes: { period: input.period, unitsSold: v.unitsSold, revenueCents: v.revenueCents, profitCents: v.profitCents }, reason: input.reason.trim() },
  };
}

/**
 * A55 with `dryRun: true`: what the correction would do, before an admin
 * acting as the company applies it (04: "still sees the preview first").
 */
export async function previewCorrection(id: string, input: CorrectionInput, companyId?: string): Promise<ActionResult<SettlementPreview>> {
  if (!isToken(id)) return badId();
  const { fields, body } = correctionBody(input);
  if (!body) return { ok: false, error: invalid(fields) };
  return apiWrite(`${path(id)}/requests`, "POST", { ...body, dryRun: true }, settlementPreview, as(companyId));
}

/** A55. An owner's correction is a request an admin decides; an admin's applies at once, with a fresh code. */
export async function requestCorrection(id: string, input: CorrectionInput, companyId?: string): Promise<ActionResult<CorrectionResult>> {
  if (!isToken(id)) return badId();
  const { fields, body } = correctionBody(input);
  if (!body) return { ok: false, error: invalid(fields) };
  // The token only goes out when there is one; a company owner's request never needs it.
  return apiWrite(`${path(id)}/requests`, "POST", { ...body, dryRun: false }, correctionResult, { ...as(companyId), stepUp: true });
}

/** A56. What approving a correction request would do: who was under- or overpaid, and what can't be recovered. */
export async function getCorrectionPreview(requestId: string): Promise<ActionResult<SettlementPreview>> {
  if (!isToken(requestId)) return { ok: false, error: { code: "not_found", message: "This request no longer exists.", status: 404 } };
  return apiWrite(`/admin/requests/${encodeURIComponent(requestId)}/preview`, "GET", undefined, settlementPreview);
}
