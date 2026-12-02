import {
  canCancel,
  canRunPayout,
  emptyFakeDeposit,
  emptyGenerateSales,
  emptyPayout,
  fakeDepositErrors,
  generateSalesErrors,
  payOutNowErrors,
  previewProblem,
  toEndUnitValue,
  toFakeDeposit,
  toGeneratedSales,
} from "@/lib/investments/form";
import { STUCK_REASONS, eventLabel, investmentStatus, profitTone, signedCents } from "@/lib/investments/labels";
import { INVESTMENT_QUERY, investmentSearch, investorInvestmentSearch, scopeText } from "@/lib/investments/query";
import { parseListQuery } from "@/lib/tables/query";
import { makePayoutPreview } from "@/test/factories";

describe("investment labels", () => {
  it("names statuses, events and stuck reasons", () => {
    expect(investmentStatus("paid_out")).toMatchObject({ label: "Paid out", tone: "success" });
    expect(investmentStatus("odd" as never).label).toBe("Calculating");
    expect(eventLabel("cancelled")).toBe("Cancelled, money back in the wallet");
    expect(eventLabel("moved_house")).toBe("Moved house");
    expect(STUCK_REASONS.data_missing.label).toBe("Sales data missing");
  });

  it("signs a profit or a loss", () => {
    expect(signedCents(2000)).toBe("+$20.00");
    expect(signedCents(-1500)).toBe("−$15.00");
    expect(signedCents(0)).toBe("$0.00");
    expect([profitTone(1), profitTone(-1), profitTone(0)]).toEqual(["success", "danger", "neutral"]);
  });
});

describe("investment query", () => {
  it("keeps allowed filters and sends dates as whole UTC days", () => {
    const query = parseListQuery({ status: "calculating", plan: "low_risk", investorId: "inv_1", from: "2026-11-01", to: "2026-11-30", bogus: "x" }, INVESTMENT_QUERY);
    expect(query.filters).toEqual({ plan: "low_risk", investorId: "inv_1", from: "2026-11-01", to: "2026-11-30" });
    expect(investmentSearch(query)).toBe("status=calculating&plan=low_risk&investorId=inv_1&limit=25&from=2026-11-01T00%3A00%3A00Z&to=2026-11-30T23%3A59%3A59Z");
    expect(investmentSearch({ ...query, filters: undefined })).toBe("status=calculating&limit=25");
    expect(parseListQuery({ plan: "medium" }, INVESTMENT_QUERY).filters).toEqual({});
  });

  it("reads one investor's and says what a list is limited to", () => {
    expect(investorInvestmentSearch("inv_1", 25)).toBe("investorId=inv_1&limit=25");
    expect(scopeText({ investorId: "i", productId: "p" })).toBe("Showing one investor, one product.");
    expect(scopeText({ companyId: "c" })).toBe("Showing one company.");
    expect(scopeText({ plan: "high_risk" })).toBeNull();
    expect(scopeText(undefined)).toBeNull();
  });
});

describe("payout preview", () => {
  const investment = { plan: "high_risk" as const, amountCents: 100000 };

  it("lets a preview that adds up go ahead", () => {
    expect(emptyPayout()).toEqual({ useLatestData: true, reason: "" });
    expect(previewProblem(investment, makePayoutPreview())).toBeNull();
    expect(previewProblem(investment, makePayoutPreview({ profitCents: -1500, transactionFeeCents: 0, payoutCents: 98500 }))).toBeNull();
  });

  it("stops one that pays Low risk less than the amount in, or doesn't add up", () => {
    expect(previewProblem({ ...investment, plan: "low_risk" }, makePayoutPreview({ profitCents: -1500, transactionFeeCents: 0, payoutCents: 98500 }))).toMatch(/Low risk never pays less/);
    expect(previewProblem({ ...investment, plan: "low_risk" }, makePayoutPreview({ profitCents: 0, transactionFeeCents: 0, payoutCents: 100000, lowRiskFloorApplied: true }))).toBeNull();
    expect(previewProblem(investment, makePayoutPreview({ payoutCents: 101000 }))).toMatch(/don't add up/);
  });

  it("knows which investments an admin can act on", () => {
    expect([canCancel({ status: "active" }), canCancel({ status: "calculating" })]).toEqual([true, false]);
    expect([canRunPayout({ status: "calculating" }), canRunPayout({ status: "paid_out" })]).toEqual([true, false]);
  });
});

describe("test control forms", () => {
  it("checks pay out now's optional unit value", () => {
    expect(payOutNowErrors({ endUnitValue: "" })).toEqual({});
    expect(payOutNowErrors({ endUnitValue: "118.5" })).toEqual({});
    expect(payOutNowErrors({ endUnitValue: "-1" })).toHaveProperty("endUnitValue");
    expect(payOutNowErrors({ endUnitValue: "abc" })).toHaveProperty("endUnitValue");
    expect(toEndUnitValue({ endUnitValue: " 118.5 " })).toBe(118.5);
    expect(toEndUnitValue({ endUnitValue: " " })).toBeNull();
  });

  it("checks a fake deposit", () => {
    expect(fakeDepositErrors({ ...emptyFakeDeposit(), amount: "1,000" })).toEqual({});
    expect(fakeDepositErrors({ asset: "BTC", network: "SOL", amount: "0" })).toEqual({ asset: expect.any(String), network: expect.any(String), amount: expect.any(String) });
    expect(toFakeDeposit({ asset: "USDT", network: "TRC20", amount: "$1,000.50" })).toEqual({ asset: "USDT", network: "TRC20", amountCents: 100050 });
    expect(toFakeDeposit({ asset: "USDT", network: "TRC20", amount: "x" }).amountCents).toBe(0);
  });

  it("checks generated sales", () => {
    expect(generateSalesErrors({ ...emptyGenerateSales(), averageRevenue: "500" })).toEqual({});
    expect(generateSalesErrors({ days: "91", averageRevenue: "" })).toEqual({ days: expect.any(String), averageRevenue: expect.any(String) });
    expect(generateSalesErrors({ days: "1.5", averageRevenue: "5" })).toHaveProperty("days");
    expect(toGeneratedSales({ days: " 30 ", averageRevenue: "500" })).toEqual({ days: 30, averageRevenueCents: 50000 });
    expect(toGeneratedSales({ days: "30", averageRevenue: "" }).averageRevenueCents).toBe(0);
  });
});
