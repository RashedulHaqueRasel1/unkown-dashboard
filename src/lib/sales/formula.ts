import { fromZoneInput, toZoneInput } from "@/lib/utils/time";
import type { AdminCandle, FormulaInput, FormulaType, SalesInterval, UnitValueFormula } from "@/types/sales";

/**
 * The unit value formula and hand-edited candles (flows F8, F8b; A57 to A62).
 * Only admins change them. Pure, so it can be tested.
 */

export const FORMULA_TYPES: { value: FormulaType; label: string; hint: string }[] = [
  { value: "profit_based", label: "Profit-based", hint: "Moves with the investors' share of each period's profit. The default." },
  { value: "revenue_based", label: "Revenue-based", hint: "Like profit-based, with profit estimated from revenue × the product's margin. For profit reported late." },
  { value: "manual", label: "Manual", hint: "No calculation. An admin sets every candle by hand." },
];

export const formulaLabel = (type: FormulaType) => FORMULA_TYPES.find((t) => t.value === type)?.label ?? type;

export const INTERVALS: { value: SalesInterval; label: string }[] = [
  { value: "1h", label: "Every hour" },
  { value: "1d", label: "Every day" },
];

export const intervalLabel = (interval: SalesInterval) => INTERVALS.find((i) => i.value === interval)?.label ?? interval;

/** The limit per period an admin starts from (04): 2% an hour, 10% a day. */
export const defaultMaxChange = (interval: SalesInterval) => (interval === "1h" ? 2 : 10);

export type FormulaFormInput = { type: FormulaType; startUnitValue: string; interval: SalesInterval; maxChangePercent: string; effectiveFrom: string };

/** The form filled from the saved formula; the new one starts from the next hour by default. */
export function formulaToInput(f: UnitValueFormula, now: number): FormulaFormInput {
  const nextHour = Math.ceil((now + 1) / 3_600_000) * 3_600_000;
  return {
    type: f.type,
    startUnitValue: String(f.startUnitValue),
    interval: f.interval,
    maxChangePercent: String(f.maxChangePercent),
    effectiveFrom: toZoneInput(new Date(Math.max(nextHour, Date.parse(f.effectiveFrom))).toISOString()),
  };
}

const positive = (text: string) => {
  const n = Number(text.trim());
  return text.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * Field errors for A58 and A59. Revenue-based needs the product's margin;
 * the new formula can't start in the past.
 */
export function formulaErrors(input: FormulaFormInput, options: { marginSet: boolean; now: number }): Record<string, string> {
  const fields: Record<string, string> = {};
  if (!FORMULA_TYPES.some((t) => t.value === input.type)) fields.type = "Choose how the unit value is worked out.";
  else if (input.type === "revenue_based" && !options.marginSet) fields.type = "Set the product's margin first. Revenue-based estimates profit from it.";
  if (positive(input.startUnitValue) === null) fields.startUnitValue = "Enter a starting unit value above 0, like 100.00.";
  if (input.interval !== "1h" && input.interval !== "1d") fields.interval = "Choose how often a candle is made.";
  const max = positive(input.maxChangePercent);
  if (max === null || max > 100) fields.maxChangePercent = "Enter a limit above 0 and up to 100%.";
  const from = fromZoneInput(input.effectiveFrom);
  if (!from) fields.effectiveFrom = "Choose when it starts.";
  else if (Date.parse(from) < options.now) fields.effectiveFrom = "Choose a time from now on. Earlier candles stay as they are.";
  return fields;
}

/** The body for A58 and A59, once `formulaErrors` found nothing. */
export function toFormula(input: FormulaFormInput): FormulaInput {
  return {
    type: input.type,
    startUnitValue: Number(input.startUnitValue.trim()),
    interval: input.interval,
    maxChangePercent: Number(input.maxChangePercent.trim()),
    effectiveFrom: fromZoneInput(input.effectiveFrom) ?? "",
  };
}

/* ----------------------------------------------------------------------------
 * Candles (A61)
 * ------------------------------------------------------------------------- */

export type CandleInput = { o: string; h: string; l: string; c: string };

export const candleToInput = (c: Pick<AdminCandle, "o" | "h" | "l" | "c">): CandleInput => ({ o: String(c.o), h: String(c.h), l: String(c.l), c: String(c.c) });

/** All above 0, and low ≤ open, close ≤ high (A61 answers 422 otherwise). */
export function candleErrors(input: CandleInput): Record<string, string> {
  const fields: Record<string, string> = {};
  const values = { o: positive(input.o), h: positive(input.h), l: positive(input.l), c: positive(input.c) };
  for (const key of ["o", "h", "l", "c"] as const) if (values[key] === null) fields[key] = "Enter a value above 0.";
  if (Object.keys(fields).length) return fields;
  const { o, h, l, c } = values as Record<keyof CandleInput, number>;
  if (l > Math.min(o, c)) fields.l = "Low can't be above open or close.";
  if (h < Math.max(o, c)) fields.h = "High can't be below open or close.";
  return fields;
}

export const toCandle = (input: CandleInput) => ({ o: Number(input.o), h: Number(input.h), l: Number(input.l), c: Number(input.c) });

/** "121.38": unit values read with up to 6 decimals, trailing zeros dropped, at least 2. */
export function formatUnitValue(n: number): string {
  const fixed = n.toFixed(6).replace(/0+$/, "");
  const [whole, frac = ""] = fixed.split(".");
  return `${whole}.${frac.padEnd(2, "0")}`;
}

/** The range of `from`…`to` a recalculation covers, from two UTC datetime-local inputs. */
export function rangeErrors(input: { from: string; to: string }, now: number): Record<string, string> {
  const fields: Record<string, string> = {};
  const from = fromZoneInput(input.from);
  const to = fromZoneInput(input.to);
  if (!from) fields.from = "Choose where it starts.";
  if (!to) fields.to = "Choose where it ends.";
  else if (Date.parse(to) > now) fields.to = "Choose a time that has passed.";
  if (from && to && Date.parse(from) >= Date.parse(to)) fields.to = "The end must be after the start.";
  return fields;
}
