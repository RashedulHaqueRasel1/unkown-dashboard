import {
  changeText,
  csvFileError,
  csvTemplate,
  csvTemplateHref,
  dailyRevenue,
  emptySalesInput,
  importSummaryText,
  parseCount,
  parseMoney,
  rowToInput,
  rowsToSave,
  rowsWorthShowing,
  salesErrors,
  toInvestorsCents,
  toSalesValues,
} from "@/lib/sales/form";
import {
  candleErrors,
  candleToInput,
  defaultMaxChange,
  formatUnitValue,
  formulaErrors,
  formulaLabel,
  formulaToInput,
  intervalLabel,
  rangeErrors,
  toCandle,
  toFormula,
} from "@/lib/sales/formula";
import { floorPeriod, isAligned, isHeld, isLocked, isOpenPeriod, lastDays, lastEndedPeriod, periodFromInput, periodIso, periodLabel, periodToInput } from "@/lib/sales/period";
import { makeFormula, makeSalesRow } from "@/test/factories";
import type { ImportRow } from "@/types/sales";

const NOW = Date.parse("2026-12-02T15:17:00Z");

describe("sales periods", () => {
  it("floors to the interval and spells periods like the API", () => {
    expect(floorPeriod("2026-12-02T15:17:30Z", "1h")).toBe("2026-12-02T15:00:00Z");
    expect(floorPeriod("2026-12-02T15:17:30Z", "1d")).toBe("2026-12-02T00:00:00Z");
    expect(periodIso(Date.parse("2026-12-02T15:00:00.000Z"))).toBe("2026-12-02T15:00:00Z");
    expect(isAligned("2026-12-02T15:00:00Z", "1h")).toBe(true);
    expect(isAligned("2026-12-02T15:00:00Z", "1d")).toBe(false);
    expect(isAligned("nope", "1h")).toBe(false);
  });

  it("knows which periods have ended, and offers the last one", () => {
    expect(isOpenPeriod("2026-12-02T15:00:00Z", "1h", NOW)).toBe(true);
    expect(isOpenPeriod("2026-12-02T14:00:00Z", "1h", NOW)).toBe(false);
    expect(lastEndedPeriod("1h", NOW)).toBe("2026-12-02T14:00:00Z");
    expect(lastEndedPeriod("1d", NOW)).toBe("2026-12-01T00:00:00Z");
  });

  it("reads hours in Bangladesh time and days as UTC dates, and turns form input back into a period start", () => {
    expect(periodLabel("2026-12-01T00:00:00Z", "1d")).toBe("1 Dec 2026");
    expect(periodLabel("2026-12-01T14:00:00Z", "1h")).toBe("1 Dec 2026, 8:00 pm");
    expect(periodFromInput("2026-12-01", "1d")).toBe("2026-12-01T00:00:00Z");
    expect(periodFromInput(" 2026-12-01T20:00 ", "1h")).toBe("2026-12-01T14:00:00Z");
    expect(periodFromInput("2026-12-01T20:30", "1h")).toBeNull();
    expect(periodFromInput("2026-02-30T10:00", "1h")).toBeNull();
    expect(periodFromInput("2026-12-01", "1h")).toBeNull();
    expect(periodFromInput("2026-02-30", "1d")).toBeNull();
    expect(periodToInput("2026-12-01T14:00:00Z", "1h")).toBe("2026-12-01T20:00");
    expect(periodToInput("2026-12-01T00:00:00Z", "1d")).toBe("2026-12-01");
  });

  it("tells locked and held rows apart", () => {
    expect(isLocked(makeSalesRow())).toBe(false);
    expect(isLocked(makeSalesRow({ lockedAt: "2026-12-02T00:00:00Z" }))).toBe(true);
    const flag = { code: "unusual_value" as const, message: "Revenue is 4× the 30-day average." };
    expect(isHeld(makeSalesRow({ flag }))).toBe(true);
    expect(isHeld(makeSalesRow({ flag, releasedBy: { kind: "admin", id: "stf_1", name: "Arif", onBehalfOf: null } }))).toBe(false);
    expect(isHeld(makeSalesRow())).toBe(false);
  });

  it("covers the last days up to the end of today", () => {
    expect(lastDays(30, NOW)).toEqual({ from: "2026-11-03T00:00:00Z", to: "2026-12-03T00:00:00Z" });
  });
});

describe("sales form", () => {
  it("parses money and counts as people type them", () => {
    expect(parseMoney("$1,405.00")).toBe(140500);
    expect(parseMoney("12.5")).toBe(1250);
    expect(parseMoney("-12.50")).toBeNull();
    expect(parseMoney("-12.50", true)).toBe(-1250);
    expect(parseMoney("-0", true)).toBe(0);
    expect(parseMoney("12,40O")).toBeNull();
    expect(parseMoney("1.234")).toBeNull();
    expect(parseMoney("9".repeat(20))).toBeNull();
    expect(parseCount("3,150")).toBe(3150);
    expect(parseCount("1.5")).toBeNull();
    expect(parseCount("9".repeat(20))).toBeNull();
  });

  it("checks a period's numbers, keyed like the API", () => {
    const good = { period: "2026-12-01", unitsSold: "281", revenue: "1405.00", profit: "-12.50", stockInMarket: "" };
    expect(salesErrors(good, "1d", { now: NOW })).toEqual({});
    expect(salesErrors({ ...good, period: "2026-12-02" }, "1d", { now: NOW })).toEqual({ period: expect.stringMatching(/hasn't ended/) });
    expect(salesErrors({ ...good, period: "" }, "1h", { now: NOW })).toEqual({ period: "Choose a day and an hour." });
    expect(salesErrors({ ...good, period: "" }, "1d", { now: NOW })).toEqual({ period: "Choose a day." });
    expect(salesErrors({ ...good, period: "" }, "1d", { now: NOW, needsPeriod: false })).toEqual({});
    expect(Object.keys(salesErrors({ period: "2026-12-01", unitsSold: "x", revenue: "-1", profit: "", stockInMarket: "1.2" }, "1d", { now: NOW })).sort()).toEqual([
      "profitCents",
      "revenueCents",
      "stockInMarket",
      "unitsSold",
    ]);
    expect(Object.keys(salesErrors({} as never, "1d", { now: NOW })).sort()).toEqual(["period", "profitCents", "revenueCents", "unitsSold"]);
  });

  it("turns the form into cents, and a row back into the form", () => {
    expect(toSalesValues({ period: "", unitsSold: "12", revenue: "60", profit: "-1.5", stockInMarket: " " })).toEqual({ unitsSold: 12, revenueCents: 6000, profitCents: -150, stockInMarket: null });
    expect(toSalesValues({ period: "", unitsSold: "x", revenue: "x", profit: "x", stockInMarket: "4" })).toEqual({ unitsSold: 0, revenueCents: 0, profitCents: 0, stockInMarket: 4 });
    expect(rowToInput(makeSalesRow(), "2026-12-01")).toEqual({ period: "2026-12-01", unitsSold: "281", revenue: "1405.00", profit: "252.90", stockInMarket: "3150" });
    expect(rowToInput(makeSalesRow({ stockInMarket: null }), "p").stockInMarket).toBe("");
    expect(emptySalesInput()).toEqual({ period: "", unitsSold: "", revenue: "", profit: "", stockInMarket: "" });
  });

  it("gives investors their share of profit, never of a loss", () => {
    expect(toInvestorsCents(25290, 40)).toBe(10116);
    expect(toInvestorsCents(-100, 40)).toBe(0);
    expect(toInvestorsCents(100, null)).toBe(0);
  });

  it("sums revenue per UTC day for the chart, with empty days at 0", () => {
    const days = dailyRevenue(
      [
        { period: "2026-12-02T01:00:00Z", revenueCents: 100 },
        { period: "2026-12-02T02:00:00Z", revenueCents: 50 },
        { period: "2026-11-30T00:00:00Z", revenueCents: 7 },
        { period: "2026-10-01T00:00:00Z", revenueCents: 999 },
      ],
      3,
      NOW,
    );
    expect(days).toEqual([
      { day: "2026-11-30", revenueCents: 7 },
      { day: "2026-12-01", revenueCents: 0 },
      { day: "2026-12-02", revenueCents: 150 },
    ]);
  });
});

describe("CSV import", () => {
  it("offers a template per interval", () => {
    expect(csvTemplate("1d")).toContain("2026-11-28,281");
    expect(csvTemplate("1h")).toContain("2026-11-28T14:00,281");
    expect(csvTemplateHref("1d")).toMatch(/^data:text\/csv;charset=utf-8,period%2CunitsSold/);
  });

  it("checks the file before it is sent", () => {
    expect(csvFileError(null)).toMatch(/Choose a CSV/);
    expect(csvFileError({ name: "a.csv", type: "text/csv", size: 0 })).toMatch(/Choose a CSV/);
    expect(csvFileError({ name: "a.xlsx", type: "application/zip", size: 10 })).toMatch(/\.csv/);
    expect(csvFileError({ name: "a.csv", type: "", size: 6 * 1024 * 1024 })).toMatch(/5 MB/);
    expect(csvFileError({ name: "SALES.CSV", type: "", size: 10 })).toBeNull();
    expect(csvFileError({ name: "sales", type: "application/vnd.ms-excel", size: 10 })).toBeNull();
  });

  it("sums up a preview in words", () => {
    expect(importSummaryText({ rows: 30, new: 28, changed: 1, unchanged: 0, errors: 1, warnings: 1 })).toBe("30 rows · 28 new · 1 changes existing · 1 error · 1 to check");
    expect(importSummaryText({ rows: 1, new: 0, changed: 2, unchanged: 3, errors: 2, warnings: 0 })).toBe("1 row · 2 change existing · 3 unchanged · 2 errors");
    expect(rowsToSave({ rows: 30, new: 28, changed: 1, unchanged: 0, errors: 1, warnings: 1 })).toBe(29);
  });

  it("says what a changed row changes, and lists errors first", () => {
    expect(changeText({ before: { revenueCents: 120000, unitsSold: 3 }, after: { revenueCents: 125000, unitsSold: 3, other: 1 } })).toBe("revenue $1,200.00 → $1,250.00");
    expect(changeText({ before: { stockInMarket: null }, after: { stockInMarket: 5 } })).toBe("stock — → 5");
    expect(changeText({ before: { unitsSold: "a" }, after: { unitsSold: "b" } })).toBe("units a → b");
    expect(changeText({ before: null, after: null })).toBe("");
    const rows: ImportRow[] = [
      { row: 5, period: null, action: "change", message: null, before: {}, after: {} },
      { row: 9, period: null, action: "new", message: null, before: null, after: {} },
      { row: 7, period: null, action: "new", message: "Revenue is 4×.", before: null, after: {} },
      { row: 8, period: null, action: "error", message: "Bad.", before: null, after: null },
      { row: 2, period: null, action: "error", message: "Bad.", before: null, after: null },
    ];
    expect(rowsWorthShowing(rows).map((r) => r.row)).toEqual([2, 8, 7, 5]);
  });
});

describe("unit value formula and candles", () => {
  const input = { type: "profit_based" as const, startUnitValue: "100", interval: "1h" as const, maxChangePercent: "2", effectiveFrom: "2026-12-03T00:00" };

  it("labels types and intervals", () => {
    expect(formulaLabel("revenue_based")).toBe("Revenue-based");
    expect(formulaLabel("other" as never)).toBe("other");
    expect(intervalLabel("1d")).toBe("Every day");
    expect(intervalLabel("2h" as never)).toBe("2h");
    expect(defaultMaxChange("1h")).toBe(2);
    expect(defaultMaxChange("1d")).toBe(10);
  });

  it("fills the form from the saved formula, starting from the next hour", () => {
    expect(formulaToInput(makeFormula(), NOW)).toEqual({ type: "profit_based", startUnitValue: "100", interval: "1h", maxChangePercent: "2", effectiveFrom: "2026-12-02T22:00" });
    expect(formulaToInput(makeFormula({ effectiveFrom: "2026-12-10T00:00:00Z" }), NOW).effectiveFrom).toBe("2026-12-10T06:00");
  });

  it("checks the formula: margin for revenue-based, nothing in the past", () => {
    expect(formulaErrors(input, { marginSet: false, now: NOW })).toEqual({});
    expect(formulaErrors({ ...input, type: "revenue_based" }, { marginSet: false, now: NOW })).toEqual({ type: expect.stringMatching(/margin/) });
    expect(formulaErrors({ ...input, type: "revenue_based" }, { marginSet: true, now: NOW })).toEqual({});
    expect(
      Object.keys(formulaErrors({ type: "x" as never, startUnitValue: "0", interval: "2h" as never, maxChangePercent: "101", effectiveFrom: "soon" }, { marginSet: true, now: NOW })).sort(),
    ).toEqual(["effectiveFrom", "interval", "maxChangePercent", "startUnitValue", "type"]);
    expect(formulaErrors({ ...input, effectiveFrom: "2026-12-01T00:00" }, { marginSet: true, now: NOW })).toEqual({ effectiveFrom: expect.stringMatching(/from now on/) });
    expect(toFormula(input)).toEqual({ type: "profit_based", startUnitValue: 100, interval: "1h", maxChangePercent: 2, effectiveFrom: "2026-12-02T18:00:00.000Z" });
    expect(toFormula({ ...input, effectiveFrom: "" }).effectiveFrom).toBe("");
  });

  it("checks a candle's shape", () => {
    expect(candleErrors({ o: "121.1", h: "121.6", l: "121", c: "121.2" })).toEqual({});
    expect(candleErrors({ o: "", h: "0", l: "x", c: "1" })).toEqual({ o: expect.any(String), h: expect.any(String), l: expect.any(String) });
    expect(candleErrors({ o: "5", h: "4", l: "6", c: "5" })).toEqual({ l: expect.any(String), h: expect.any(String) });
    expect(candleToInput({ o: 1, h: 2, l: 0.5, c: 1.5 })).toEqual({ o: "1", h: "2", l: "0.5", c: "1.5" });
    expect(toCandle({ o: "1", h: "2", l: "0.5", c: "1.5" })).toEqual({ o: 1, h: 2, l: 0.5, c: 1.5 });
  });

  it("reads unit values with at least two decimals", () => {
    expect(formatUnitValue(121.38)).toBe("121.38");
    expect(formatUnitValue(100)).toBe("100.00");
    expect(formatUnitValue(1.2345678)).toBe("1.234568");
  });

  it("checks a recalculation range", () => {
    expect(rangeErrors({ from: "2026-11-01T00:00", to: "2026-11-02T00:00" }, NOW)).toEqual({});
    expect(rangeErrors({ from: "", to: "" }, NOW)).toEqual({ from: expect.any(String), to: expect.any(String) });
    expect(rangeErrors({ from: "2026-11-01T00:00", to: "2026-12-05T00:00" }, NOW)).toEqual({ to: expect.stringMatching(/passed/) });
    expect(rangeErrors({ from: "2026-11-02T00:00", to: "2026-11-01T00:00" }, NOW)).toEqual({ to: expect.stringMatching(/after the start/) });
  });
});
