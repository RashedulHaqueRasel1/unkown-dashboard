import type { Actor } from "@/types/audit";

/**
 * Sales data, unit value and corrections
 * (docs/admin/backend-docs/04-sales-content.md, flows F8, F8a, F8b).
 */

/** The product's formula interval: one sales row per hour or per UTC day. */
export type SalesInterval = "1h" | "1d";

export type SalesFlagCode = "unusual_value" | "unit_value_capped";

export type SalesRow = {
  /** Start of the period, on the interval boundary. */
  period: string;
  interval: SalesInterval;
  unitsSold: number;
  revenueCents: number;
  /** May be negative. */
  profitCents: number;
  stockInMarket: number | null;
  enteredBy: Actor | null;
  enteredAt: string;
  /** Flagged rows show to investors, but payouts wait until an admin releases them (A54). */
  flag: { code: SalesFlagCode; message: string } | null;
  releasedBy: Actor | null;
  /** Set once a payout used the period: it then changes only through a correction (A55). */
  lockedAt: string | null;
};

export type SalesStatus = { lastPeriod: string | null; expectedBy: string | null; late: boolean };

/** A50: the rows, newest first, and whether data is late. */
export type SalesList = { data: SalesRow[]; nextCursor: string | null; status: SalesStatus };

/** What a person types for one period (A51); the API wants cents. */
export type SalesValues = { unitsSold: number; revenueCents: number; profitCents: number; stockInMarket: number | null };

export type ImportAction = "new" | "change" | "unchanged" | "error";

export type ImportRow = {
  row: number;
  period: string | null;
  action: ImportAction;
  /** The error, or a warning on a row that is still saved ("Revenue is 4× the 30-day average."). */
  message: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

/** A52 (preview) and A53 (saved, with `committedAt`). */
export type SalesImport = {
  importId: string;
  expiresAt: string;
  summary: { rows: number; new: number; changed: number; unchanged: number; errors: number; warnings: number };
  rows: ImportRow[];
  committedAt: string | null;
};

/** A56, and A55 / A61 / A62 with `dryRun`: what approving a correction would do to paid-out investments. */
export type SettlementPreview = {
  currency: "USD";
  investmentsAffected: number;
  underpaid: { count: number; totalCents: number };
  overpaid: { count: number; totalCents: number; recoverableNowCents: number; notRecoverableCents: number; investorsShortCount: number };
  candlesChanged: number;
  runningInvestmentsAffected: number;
};

export type FormulaType = "profit_based" | "revenue_based" | "manual";

export type FormulaVersion = {
  type: FormulaType;
  startUnitValue: number;
  interval: SalesInterval;
  effectiveFrom: string;
  setBy: Actor;
  reason: string;
};

/** A57: how the unit value is worked out from sales, set by an admin per product. */
export type UnitValueFormula = {
  type: FormulaType;
  startUnitValue: number;
  interval: SalesInterval;
  maxChangePercent: number;
  effectiveFrom: string;
  history: FormulaVersion[];
};

/** What an admin chooses in A58 (preview) and A59 (save, with a reason). */
export type FormulaInput = {
  type: FormulaType;
  startUnitValue: number;
  interval: SalesInterval;
  maxChangePercent: number;
  effectiveFrom: string;
};

/** The investor app's candle (endpoint 26). */
export type Candle = { t: string; o: number; h: number; l: number; c: number };

/** A58: the last 30 days drawn both ways. */
export type FormulaPreview = { current: Candle[]; proposed: Candle[]; runningInvestmentsAffected: number };

/** A60: a candle with where it came from and whether a payout used it. */
export type AdminCandle = Candle & { source: "formula" | "manual"; editedBy: Actor | null; usedInPayouts: boolean };

/** A61 and A62 with `dryRun: true`: the settlement and the candles that would change. */
export type CandlePreview = { preview: SettlementPreview; candles: AdminCandle[] };
