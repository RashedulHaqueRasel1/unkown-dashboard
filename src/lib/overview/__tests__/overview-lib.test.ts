import { emptyExpense, expenseErrors, categoryLabel, isExpenseCategory, isExpenseSource, toExpense } from "@/lib/overview/expense";
import {
  ago,
  arcPath,
  bucketLabel,
  changeText,
  compactMoney,
  countdownText,
  coverage,
  durationText,
  easeOut,
  linePath,
  niceMax,
  seriesTotal,
  slices,
  timeLeft,
} from "@/lib/overview/format";
import { DEFAULT_RANGE, OVERVIEW_RANGES, RANGE_LABELS, comparePhrase, isRange, parseRange, rangePhrase } from "@/lib/overview/range";

const NOW = Date.parse("2026-12-10T15:30:00Z");

describe("overview ranges", () => {
  it("lists every filter with a label, and reads ?range= safely", () => {
    expect(OVERVIEW_RANGES).toHaveLength(14);
    for (const r of OVERVIEW_RANGES) expect(RANGE_LABELS[r]).toBeTruthy();
    expect(parseRange("7d")).toBe("7d");
    expect(parseRange("1y")).toBe(DEFAULT_RANGE);
    expect(parseRange(undefined)).toBe("today");
    expect(isRange(["7d"])).toBe(false);
  });

  it("says the period and what it is compared with", () => {
    expect(rangePhrase("today")).toBe("today");
    expect(rangePhrase("all")).toBe("all time");
    expect(rangePhrase("4h")).toBe("in the last 4 hours");
    expect(rangePhrase("3m")).toBe("in the last 3 months");
    expect(comparePhrase("all")).toBeNull();
    expect(comparePhrase("today")).toBe("vs yesterday by now");
    expect(comparePhrase("12h")).toBe("vs the 12 hours before");
    expect(comparePhrase("7d")).toBe("vs the 7 days before");
  });
});

describe("overview format", () => {
  it("counts down to the second, and says Now once passed", () => {
    expect(countdownText("2026-12-10T15:30:05Z", NOW)).toBe("00:00:05");
    expect(countdownText("2026-12-12T19:35:09Z", NOW)).toBe("2d 04:05:09");
    expect(countdownText("2026-12-10T15:00:00Z", NOW)).toBe("Now");
    expect(timeLeft("2026-12-10T16:31:00Z", NOW)).toEqual({ done: false, days: 0, hours: 1, minutes: 1, seconds: 0 });
  });

  it("says how long ago", () => {
    expect(ago(NOW - 3000, NOW)).toBe("3s ago");
    expect(ago("2026-12-10T15:26:00Z", NOW)).toBe("4m ago");
    expect(ago("2026-12-10T13:30:00Z", NOW)).toBe("2h ago");
    expect(ago("2026-12-07T15:30:00Z", NOW)).toBe("3d ago");
    expect(ago(NOW + 5000, NOW)).toBe("0s ago");
  });

  it("writes changes with a sign", () => {
    expect(changeText(null)).toBeNull();
    expect(changeText(0)).toBe("0%");
    expect(changeText(12.54)).toBe("+12.5%");
    expect(changeText(-3)).toBe("−3%");
    expect(changeText(25000)).toBe("+25k%");
  });

  it("writes money short for chart axes", () => {
    expect(compactMoney(0)).toBe("$0");
    expect(compactMoney(95_000)).toBe("$950");
    expect(compactMoney(4_860_000)).toBe("$48.6K");
    expect(compactMoney(120_000_000)).toBe("$1.2M");
    expect(compactMoney(-4_860_000)).toBe("-$48.6K");
  });

  it("writes durations", () => {
    expect(durationText(null)).toBe("—");
    expect(durationText(400)).toBe("1s");
    expect(durationText(45 * 60_000)).toBe("45m");
    expect(durationText(3 * 3_600_000 + 10 * 60_000)).toBe("3h 10m");
    expect(durationText(2 * 86_400_000 + 4 * 3_600_000)).toBe("2d 4h");
  });

  it("labels chart buckets by time or by day, in Bangladesh time", () => {
    expect(bucketLabel("2026-12-10T12:00:00Z", 3_600_000)).toBe("18:00");
    expect(bucketLabel("2026-12-09T18:00:00Z", 86_400_000)).toBe("10 Dec");
  });

  it("picks a tidy axis top", () => {
    expect(niceMax([])).toBe(100);
    expect(niceMax([0, 0])).toBe(100);
    expect(niceMax([60000])).toBe(100000);
    expect(niceMax([1200])).toBe(2000);
    expect(niceMax([230])).toBe(250);
    expect(niceMax([4100])).toBe(5000);
  });

  it("draws lines and donut slices", () => {
    expect(linePath([])).toBe("");
    expect(linePath([{ x: 1, y: 2 }])).toBe("M1,2");
    expect(linePath([{ x: 0, y: 10 }, { x: 10, y: 0 }])).toBe("M0,10 C5,10 5,0 10,0");
    const [a, b] = slices([1, 3]);
    expect(a.start).toBeCloseTo(-Math.PI / 2);
    expect(a.end - a.start).toBeCloseTo(Math.PI / 2);
    expect(b.end - b.start).toBeCloseTo((3 * Math.PI) / 2);
    expect(slices([0, 0]).every((s) => s.end === s.start)).toBe(true);
    expect(arcPath(70, 70, 50, 0, Math.PI * 2)).toContain("A50,50 0 1 1");
    expect(arcPath(70, 70, 50, 0, Math.PI / 2)).toBe("M120.00,70.00 A50,50 0 0 1 70.00,120.00");
    expect(arcPath(70, 70, 50, 0, Math.PI * 1.5)).toContain(" 0 1 1 ");
  });

  it("adds a series, measures cover and eases", () => {
    expect(seriesTotal([{ at: "x", invested: 1, deposits: 2, withdrawals: 3, payouts: 4 }, { at: "y", invested: 5, deposits: 0, withdrawals: 0, payouts: 0 }], "invested")).toBe(6);
    expect(coverage(100, 0)).toBe(100);
    expect(coverage(-5, 100)).toBe(0);
    expect(coverage(50, 200)).toBe(25);
    expect(coverage(500, 200)).toBe(100);
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(2)).toBe(1);
    expect(easeOut(0.5)).toBeCloseTo(0.875);
  });
});

describe("expense form", () => {
  it("starts on today, and checks every field", () => {
    const empty = emptyExpense(NOW);
    expect(empty).toMatchObject({ spentOn: "2026-12-10", category: "servers", paidFrom: "platform_revenue" });
    expect(expenseErrors(empty, NOW)).toEqual({ amount: "Write an amount in dollars, like 250." });
    const bad = { ...empty, amount: "10", category: "travel", paidFrom: "bank", spentOn: "2026-13-40", reference: "x".repeat(201) } as never;
    expect(Object.keys(expenseErrors(bad, NOW)).sort()).toEqual(["category", "paidFrom", "reference", "spentOn"]);
    expect(expenseErrors({ ...empty, amount: "10", spentOn: "2026-12-11" }, NOW)).toEqual({ spentOn: "This date is in the future." });
  });

  it("turns the form into the API's body", () => {
    expect(toExpense({ amount: "1,250.50", category: "marketing", paidFrom: "reserve_fund", spentOn: "2026-12-09", reference: "  ", reason: " Ads " })).toEqual({
      amountCents: 125050,
      category: "marketing",
      paidFrom: "reserve_fund",
      spentAt: "2026-12-09T06:00:00.000Z",
      reference: null,
      reason: "Ads",
    });
    expect(toExpense({ ...emptyExpense(NOW), amount: "x" }).amountCents).toBe(0);
  });

  it("names categories and checks values", () => {
    expect(categoryLabel("servers")).toBe("Servers and software");
    expect(categoryLabel("new_kind")).toBe("new kind");
    expect(isExpenseCategory("office")).toBe(true);
    expect(isExpenseCategory(3)).toBe(false);
    expect(isExpenseSource("reserve_fund")).toBe(true);
    expect(isExpenseSource("outside")).toBe(false);
  });
});
