"use server";

import { invalid } from "@/lib/api/errors";
import { adminCandle, candlePreview, formulaPreview, unitValueFormula } from "@/lib/api/schemas/sales";
import { apiWrite, reasonError } from "@/lib/api/write";
import { candleErrors, formulaErrors, rangeErrors, toCandle, toFormula, type CandleInput, type FormulaFormInput } from "@/lib/sales/formula";
import { fromZoneInput } from "@/lib/utils/time";
import type { Decoder } from "@/lib/api/decode";
import { isToken } from "@/lib/utils/validation";
import type { AdminCandle, CandlePreview, FormulaPreview, UnitValueFormula } from "@/types/sales";
import type { ActionResult } from "@/types/shared";

/**
 * The unit value: its formula, hand-edited candles and recalculating from
 * sales (flows F8, F8b; A58, A59, A61, A62). Admin only. Every change that
 * can touch payouts shows a preview first (`dryRun`) and needs a fresh code.
 */

const path = (id: string) => `/admin/products/${encodeURIComponent(id)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This product no longer exists.", status: 404 } });

/** A58. The last 30 days drawn with the current and the proposed formula. */
export async function previewFormula(id: string, input: FormulaFormInput, options: { marginSet: boolean }): Promise<ActionResult<FormulaPreview>> {
  if (!isToken(id)) return badId();
  const fields = formulaErrors(input, { marginSet: Boolean(options?.marginSet), now: Date.now() });
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`${path(id)}/unit-value-formula/preview`, "POST", toFormula(input), formulaPreview);
}

/** A59. Saves it; only periods from `effectiveFrom` on use it, so earlier candles don't move. */
export async function saveFormula(id: string, input: FormulaFormInput & { reason: string }, options: { marginSet: boolean }): Promise<ActionResult<UnitValueFormula>> {
  if (!isToken(id)) return badId();
  const fields = formulaErrors(input, { marginSet: Boolean(options?.marginSet), now: Date.now() });
  const reason = reasonError(input?.reason);
  if (reason) fields.reason = reason;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`${path(id)}/unit-value-formula`, "PUT", { ...toFormula(input), reason: input.reason.trim() }, unitValueFormula, { stepUp: true });
}

type Settle = { reason: string; settlePayouts: "" | "yes" | "no"; usedInPayouts: boolean };

function settleFields(input: Settle): Record<string, string> {
  const fields: Record<string, string> = {};
  const reason = reasonError(input?.reason);
  if (reason) fields.reason = reason;
  // A payout used it, so the admin says whether paid-out investments are settled too (04, A61).
  if (input?.usedInPayouts && input.settlePayouts !== "yes" && input.settlePayouts !== "no") fields.settlePayouts = "Choose whether to settle the payouts that used it.";
  return fields;
}

const settleValue = (input: Settle) => (input.usedInPayouts ? input.settlePayouts === "yes" : false);

/** A61 with `dryRun: true`: who a candle edit would under- or overpay, and the candles that would move. */
export async function previewCandle(id: string, t: string, input: CandleInput & Settle): Promise<ActionResult<CandlePreview>> {
  if (!isToken(id) || !isToken(t)) return badId();
  const fields = { ...candleErrors(input), ...settleFields(input) };
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`${path(id)}/candles/${encodeURIComponent(t)}`, "PUT", { ...toCandle(input), reason: input.reason.trim(), settlePayouts: settleValue(input), dryRun: true }, candlePreview);
}

/** A61. Sets a candle by hand. New sales never overwrite it; only a recalculation does. */
export async function editCandle(id: string, t: string, input: CandleInput & Settle): Promise<ActionResult<AdminCandle>> {
  if (!isToken(id) || !isToken(t)) return badId();
  const fields = { ...candleErrors(input), ...settleFields(input) };
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(
    `${path(id)}/candles/${encodeURIComponent(t)}`,
    "PUT",
    { ...toCandle(input), reason: input.reason.trim(), settlePayouts: settleValue(input), dryRun: false },
    adminCandle,
    { stepUp: true },
  );
}

type RecalculateInput = { from: string; to: string; reason: string; settlePayouts: "" | "yes" | "no" };

function recalculateBody(input: RecalculateInput, dryRun: boolean): { fields: Record<string, string>; body: Record<string, unknown> | null } {
  const fields = rangeErrors(input ?? { from: "", to: "" }, Date.now());
  const reason = reasonError(input?.reason);
  if (reason) fields.reason = reason;
  // Payouts in the range are almost always affected, so the admin always chooses.
  if (input?.settlePayouts !== "yes" && input?.settlePayouts !== "no") fields.settlePayouts = "Choose whether to settle payouts that used these candles.";
  if (Object.keys(fields).length) return { fields, body: null };
  return { fields, body: { from: fromZoneInput(input.from), to: fromZoneInput(input.to), reason: input.reason.trim(), settlePayouts: input.settlePayouts === "yes", dryRun } };
}

/** A62 with `dryRun: true`. */
export async function previewRecalculate(id: string, input: RecalculateInput): Promise<ActionResult<CandlePreview>> {
  if (!isToken(id)) return badId();
  const { fields, body } = recalculateBody(input, true);
  if (!body) return { ok: false, error: invalid(fields) };
  return apiWrite(`${path(id)}/unit-value/recalculate`, "POST", body, candlePreview);
}

/** 04 doesn't give A62's answer once applied; the screen reloads the candles, so any answer counts as done. */
const done: Decoder<null> = () => ({ ok: true, value: null });

/** A62. Works out every candle in the range again with the formula in force, replacing hand edits. */
export async function recalculate(id: string, input: RecalculateInput): Promise<ActionResult<null>> {
  if (!isToken(id)) return badId();
  const { fields, body } = recalculateBody(input, false);
  if (!body) return { ok: false, error: invalid(fields) };
  return apiWrite(`${path(id)}/unit-value/recalculate`, "POST", body, done, { stepUp: true });
}
