import { periodFromInput } from "@/lib/sales/period";
import { formatCents, formatNumber } from "@/lib/utils/format";
import type { ImportRow, SalesImport, SalesInterval, SalesRow, SalesValues } from "@/types/sales";

/**
 * The sales form, CSV import and corrections (flows F8, F8a). What people
 * type is text; the API wants whole numbers and cents. Pure, so it can be
 * tested; the server actions check the same rules again.
 */

/** What the form holds: text, as typed. Money in dollars; profit may be negative. */
export type SalesInput = { period: string; unitsSold: string; revenue: string; profit: string; stockInMarket: string };

export const emptySalesInput = (period = ""): SalesInput => ({ period, unitsSold: "", revenue: "", profit: "", stockInMarket: "" });

const dollars = (cents: number) => (cents / 100).toFixed(2);

/** The form filled from a saved row, for "Edit" and "Fix…". */
export function rowToInput(row: SalesRow, periodText: string): SalesInput {
  return {
    period: periodText,
    unitsSold: String(row.unitsSold),
    revenue: dollars(row.revenueCents),
    profit: dollars(row.profitCents),
    stockInMarket: row.stockInMarket === null ? "" : String(row.stockInMarket),
  };
}

/** "1,405.00", "-12.5", "$3" → cents; null when it isn't money. `signed` lets a loss through. */
export function parseMoney(text: string, signed = false): number | null {
  const clean = text.replace(/[$,\s]/g, "");
  const pattern = signed ? /^-?\d+(\.\d{1,2})?$/ : /^\d+(\.\d{1,2})?$/;
  if (!pattern.test(clean)) return null;
  const cents = Math.round(Number(clean) * 100);
  return Number.isSafeInteger(cents) ? (Object.is(cents, -0) ? 0 : cents) : null;
}

/** A whole number of 0 or more, or null. */
export function parseCount(text: string): number | null {
  const clean = text.replace(/[,\s]/g, "");
  if (!/^\d+$/.test(clean)) return null;
  const n = Number(clean);
  return Number.isSafeInteger(n) ? n : null;
}

/** Field errors for one period, keyed like the API's (`unitsSold`, `revenueCents`…) so its 422 lands in the same place. */
export function salesErrors(input: SalesInput, interval: SalesInterval, options: { now: number; needsPeriod?: boolean }): Record<string, string> {
  const fields: Record<string, string> = {};
  if (options.needsPeriod !== false) {
    const period = periodFromInput(input.period ?? "", interval);
    if (!period) fields.period = interval === "1d" ? "Choose a day." : "Choose a day and an hour.";
    else if (Date.parse(period) + (interval === "1d" ? 86_400_000 : 3_600_000) > options.now) fields.period = "This period hasn't ended yet.";
  }
  if (parseCount(input.unitsSold ?? "") === null) fields.unitsSold = "Enter how many units sold, 0 or more.";
  if (parseMoney(input.revenue ?? "") === null) fields.revenueCents = "Enter the revenue in dollars, like 1405.00.";
  if (parseMoney(input.profit ?? "", true) === null) fields.profitCents = "Enter the profit in dollars. A loss starts with a minus: -12.50.";
  if ((input.stockInMarket ?? "").trim() && parseCount(input.stockInMarket) === null) fields.stockInMarket = "Enter a whole number, or leave it empty.";
  return fields;
}

/** The body for A51 (and a correction's numbers), once `salesErrors` found nothing. */
export function toSalesValues(input: SalesInput): SalesValues {
  return {
    unitsSold: parseCount(input.unitsSold) ?? 0,
    revenueCents: parseMoney(input.revenue) ?? 0,
    profitCents: parseMoney(input.profit, true) ?? 0,
    stockInMarket: input.stockInMarket.trim() ? parseCount(input.stockInMarket) : null,
  };
}

/** What investors were given from a period's profit (endpoint 27): none on a loss, which lowers the unit value instead. */
export function toInvestorsCents(profitCents: number, investorSharePercent: number | null): number {
  if (profitCents <= 0 || !investorSharePercent) return 0;
  return Math.round((profitCents * investorSharePercent) / 100);
}

/** Revenue per UTC day for the chart: the last `days` days, oldest first, 0 where nothing came in. */
export function dailyRevenue(rows: Pick<SalesRow, "period" | "revenueCents">[], days: number, now: number): { day: string; revenueCents: number }[] {
  const DAY = 86_400_000;
  const today = Math.floor(now / DAY) * DAY;
  const sums = new Map<number, number>();
  for (const r of rows) {
    const d = Math.floor(Date.parse(r.period) / DAY) * DAY;
    sums.set(d, (sums.get(d) ?? 0) + r.revenueCents);
  }
  return Array.from({ length: days }, (_, i) => {
    const d = today - (days - 1 - i) * DAY;
    return { day: new Date(d).toISOString().slice(0, 10), revenueCents: sums.get(d) ?? 0 };
  });
}

/* ----------------------------------------------------------------------------
 * CSV import (A52, A53)
 * ------------------------------------------------------------------------- */

export const CSV_MAX_BYTES = 5 * 1024 * 1024;

/** The template the app offers (04, "CSV import"): dates for `1d`, date and hour in UTC for `1h`. */
export function csvTemplate(interval: SalesInterval): string {
  const period = interval === "1d" ? "2026-11-28" : "2026-11-28T14:00";
  return `period,unitsSold,revenue,profit,stockInMarket\n${period},281,1405.00,252.90,3150\n`;
}

export const csvTemplateHref = (interval: SalesInterval) => `data:text/csv;charset=utf-8,${encodeURIComponent(csvTemplate(interval))}`;

/** Checks the file before it goes anywhere: a CSV of 5 MB or less. */
export function csvFileError(file: { name: string; type: string; size: number } | null): string | null {
  if (!file || file.size === 0) return "Choose a CSV file.";
  const looksCsv = /\.csv$/i.test(file.name) || file.type === "text/csv" || file.type === "application/vnd.ms-excel";
  if (!looksCsv) return "Choose a .csv file. Save it from your spreadsheet as CSV (UTF-8).";
  if (file.size > CSV_MAX_BYTES) return "The file is over 5 MB. Split it into smaller files.";
  return null;
}

/** "30 rows · 28 new · 1 changes existing · 1 error". */
export function importSummaryText(s: SalesImport["summary"]): string {
  const parts = [`${formatNumber(s.rows)} ${s.rows === 1 ? "row" : "rows"}`];
  if (s.new) parts.push(`${formatNumber(s.new)} new`);
  if (s.changed) parts.push(`${formatNumber(s.changed)} ${s.changed === 1 ? "changes" : "change"} existing`);
  if (s.unchanged) parts.push(`${formatNumber(s.unchanged)} unchanged`);
  if (s.errors) parts.push(`${formatNumber(s.errors)} ${s.errors === 1 ? "error" : "errors"}`);
  if (s.warnings) parts.push(`${formatNumber(s.warnings)} to check`);
  return parts.join(" · ");
}

/** How many rows "Save" would keep: every row that isn't an error and changes something. */
export const rowsToSave = (s: SalesImport["summary"]) => s.new + s.changed;

const VALUE_LABELS: Record<string, string> = {
  unitsSold: "units",
  revenueCents: "revenue",
  profitCents: "profit",
  stockInMarket: "stock",
};

function valueText(key: string, value: unknown): string {
  if (typeof value !== "number") return value === null || value === undefined ? "—" : String(value);
  return key.endsWith("Cents") ? formatCents(value) : formatNumber(value);
}

/** "revenue $1,200.00 → $1,250.00, profit …": what a changed row changes. */
export function changeText(row: Pick<ImportRow, "before" | "after">): string {
  const before = row.before ?? {};
  const after = row.after ?? {};
  return Object.keys(after)
    .filter((k) => k in VALUE_LABELS && before[k] !== undefined && before[k] !== after[k])
    .map((k) => `${VALUE_LABELS[k]} ${valueText(k, before[k])} → ${valueText(k, after[k])}`)
    .join(", ");
}

/** Errors first, then rows to check, then changes; new and unchanged rows without a message aren't worth a line. */
export function rowsWorthShowing(rows: ImportRow[]): ImportRow[] {
  const rank = (r: ImportRow) => (r.action === "error" ? 0 : r.message ? 1 : r.action === "change" ? 2 : 3);
  return rows.filter((r) => rank(r) < 3).sort((a, b) => rank(a) - rank(b) || a.row - b.row);
}
