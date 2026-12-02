"use client";

import { useCallback, useState } from "react";
import { editCandle, previewCandle, previewFormula, previewRecalculate, recalculate, saveFormula } from "@/actions/sales/unit-value";
import { usePreviewForm } from "@/hooks/shared/usePreviewForm";
import { toUtcInput } from "@/lib/products/form";
import { candleToInput, defaultMaxChange, formulaToInput, type CandleInput, type FormulaFormInput } from "@/lib/sales/formula";
import type { AdminCandle, SalesInterval, UnitValueFormula } from "@/types/sales";

/**
 * The admin's unit value tools (flows F8, F8b): change the formula, edit a
 * candle by hand, and recalculate from sales. Each shows its effect first and
 * asks for a fresh code to apply.
 */

type FormulaValues = FormulaFormInput & { reason: string };

/** "Unit value formula → Edit" (A58, A59). Revenue-based needs the product's margin. */
export function useFormula(productId: string, formula: UnitValueFormula, options: { marginSet: boolean; now: number }) {
  const { marginSet, now } = options;
  const [notice, setNotice] = useState<string | null>(null);
  const form = usePreviewForm(
    useCallback((v: FormulaValues) => previewFormula(productId, v, { marginSet }), [productId, marginSet]),
    useCallback((v: FormulaValues) => saveFormula(productId, v, { marginSet }), [productId, marginSet]),
    { ...formulaToInput(formula, now), reason: "" },
    { onSuccess: useCallback(() => setNotice("Saved. New candles use it from the time you chose; earlier ones stay as they are."), []) },
  );
  const { setValue, values } = form;

  return {
    form,
    notice,
    /** Switching between hourly and daily moves the limit to that interval's usual one, unless it was changed. */
    setInterval: useCallback(
      (interval: SalesInterval) => {
        if (values.maxChangePercent === String(defaultMaxChange(values.interval))) setValue("maxChangePercent", String(defaultMaxChange(interval)));
        setValue("interval", interval);
      },
      [setValue, values.interval, values.maxChangePercent],
    ),
  };
}

type CandleValues = CandleInput & { reason: string; settlePayouts: "" | "yes" | "no" };

/** "Edit" on a candle (A61). When a payout used it, the admin chooses whether to settle those payouts too. */
export function useCandleEdit(productId: string) {
  const [candle, setCandle] = useState<AdminCandle | null>(null);
  const input = useCallback((v: CandleValues) => ({ ...v, usedInPayouts: candle?.usedInPayouts ?? false }), [candle]);
  const t = candle?.t ?? "";
  const form = usePreviewForm(
    useCallback((v: CandleValues) => previewCandle(productId, t, input(v)), [productId, t, input]),
    useCallback((v: CandleValues) => editCandle(productId, t, input(v)), [productId, t, input]),
    { o: "", h: "", l: "", c: "", reason: "", settlePayouts: "" },
  );
  const { open, setValues } = form;
  return {
    form,
    candle,
    start: useCallback(
      (c: AdminCandle) => {
        setCandle(c);
        open();
        setValues({ ...candleToInput(c), reason: "", settlePayouts: "" });
      },
      [open, setValues],
    ),
  };
}

type RecalculateValues = { from: string; to: string; reason: string; settlePayouts: "" | "yes" | "no" };

/** "Recalculate from sales" (A62): every candle in the range again, replacing hand edits. */
export function useRecalculate(productId: string, defaults: { from: string; to: string }) {
  const [notice, setNotice] = useState<string | null>(null);
  const form = usePreviewForm(
    useCallback((v: RecalculateValues) => previewRecalculate(productId, v), [productId]),
    useCallback((v: RecalculateValues) => recalculate(productId, v), [productId]),
    { from: toUtcInput(defaults.from), to: toUtcInput(defaults.to), reason: "", settlePayouts: "" },
    { onSuccess: useCallback(() => setNotice("Recalculated. The chart and payouts use the new candles."), []) },
  );
  return { form, notice };
}
