import { array, boolean, either, integer, isoDateTime, map, nullable, number, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type {
  AdminCandle,
  Candle,
  CandlePreview,
  FormulaPreview,
  ImportRow,
  SalesImport,
  SalesList,
  SalesRow,
  SettlementPreview,
  UnitValueFormula,
} from "@/types/sales";

/** Decoders for docs/admin/backend-docs/04-sales-content.md (sales, corrections, unit value). */

const interval = oneOf(["1h", "1d"] as const);

/** Any JSON object: an import row's `before` and `after` hold the changed values by name. */
const anyRecord: Decoder<Record<string, unknown>> = (input, path = "$") =>
  input !== null && typeof input === "object" && !Array.isArray(input)
    ? { ok: true, value: input as Record<string, unknown> }
    : { ok: false, path, expected: "object", received: input === null ? "null" : Array.isArray(input) ? "array" : typeof input };

export const salesRow: Decoder<SalesRow> = object({
  period: isoDateTime,
  interval,
  unitsSold: integer,
  revenueCents: integer,
  profitCents: integer,
  stockInMarket: nullable(integer),
  // Rows loaded by a script or import have no person behind them: null.
  enteredBy: nullable(actor),
  enteredAt: isoDateTime,
  // An unknown flag code still holds the payout back, so it reads as the stricter one.
  flag: nullable(object({ code: oneOf(["unusual_value", "unit_value_capped"] as const, "unusual_value"), message: string })),
  releasedBy: nullable(actor),
  lockedAt: nullable(isoDateTime),
});

export const salesList: Decoder<SalesList> = object({
  data: array(salesRow),
  nextCursor: nullable(string),
  status: withDefault(object({ lastPeriod: nullable(isoDateTime), expectedBy: nullable(isoDateTime), late: withDefault(boolean, false) }), {
    lastPeriod: null,
    expectedBy: null,
    late: false,
  }),
});

const importRow: Decoder<ImportRow> = object({
  row: integer,
  period: nullable(isoDateTime),
  action: oneOf(["new", "change", "unchanged", "error"] as const, "error"),
  message: nullable(string),
  before: nullable(anyRecord),
  after: nullable(anyRecord),
});

export const salesImport: Decoder<SalesImport> = object({
  importId: string,
  expiresAt: isoDateTime,
  summary: object({ rows: integer, new: integer, changed: integer, unchanged: integer, errors: integer, warnings: withDefault(integer, 0) }),
  rows: array(importRow),
  committedAt: withDefault(nullable(isoDateTime), null),
});

export const settlementPreview: Decoder<SettlementPreview> = object({
  currency: oneOf(["USD"] as const),
  investmentsAffected: integer,
  underpaid: object({ count: integer, totalCents: integer }),
  overpaid: object({ count: integer, totalCents: integer, recoverableNowCents: integer, notRecoverableCents: integer, investorsShortCount: integer }),
  candlesChanged: integer,
  runningInvestmentsAffected: integer,
});

const formulaType = oneOf(["profit_based", "revenue_based", "manual"] as const);

export const unitValueFormula: Decoder<UnitValueFormula> = object({
  type: formulaType,
  startUnitValue: number,
  interval,
  maxChangePercent: number,
  effectiveFrom: isoDateTime,
  history: withDefault(
    array(object({ type: formulaType, startUnitValue: number, interval, effectiveFrom: isoDateTime, setBy: actor, reason: string }), { skipInvalid: true }),
    [],
  ),
});

export const candle: Decoder<Candle> = object({ t: isoDateTime, o: number, h: number, l: number, c: number });

export const formulaPreview: Decoder<FormulaPreview> = object({
  current: array(candle),
  proposed: array(candle),
  runningInvestmentsAffected: withDefault(integer, 0),
});

export const adminCandle: Decoder<AdminCandle> = object({
  t: isoDateTime,
  o: number,
  h: number,
  l: number,
  c: number,
  source: withDefault(oneOf(["formula", "manual"] as const, "formula"), "formula"),
  editedBy: nullable(actor),
  usedInPayouts: withDefault(boolean, false),
});

/** A list of candles, bare or as a page. */
export const adminCandles: Decoder<AdminCandle[]> = either(
  array(adminCandle),
  map(object({ data: array(adminCandle) }), (p) => p.data),
);

/**
 * A61 and A62 with `dryRun: true`. 04 says "the SettlementPreview and the
 * candles that would change" without naming the wrapper, so this takes
 * `{ preview, candles }`, or the preview itself with the candles beside it.
 */
export const candlePreview: Decoder<CandlePreview> = either(
  object({ preview: settlementPreview, candles: withDefault(array(adminCandle), []) }),
  (input, path) => {
    const p = settlementPreview(input, path);
    if (!p.ok) return p;
    const list = (input as { candles?: unknown }).candles;
    const candles = Array.isArray(list) ? array(adminCandle, { skipInvalid: true })(list) : null;
    return { ok: true, value: { preview: p.value, candles: candles?.ok ? candles.value : [] } };
  },
);

