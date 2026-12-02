import { commitImport, getCorrectionPreview, importSales, previewCorrection, releaseSales, requestCorrection, saveSales } from "@/actions/sales/sales";
import { editCandle, previewCandle, previewFormula, previewRecalculate, recalculate, saveFormula } from "@/actions/sales/unit-value";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeCandle, makeFormula, makeRequest, makeSalesImport, makeSalesRow, makeSettlement } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const notFound = { ok: false, error: { code: "not_found" } };
const values = { period: "", unitsSold: "281", revenue: "1405.00", profit: "252.90", stockInMarket: "3150" };
const PAST = "2026-11-30T00:00:00Z";

describe("sales actions", () => {
  useApiMock();

  it("saves a period as cents, as the company when asked", async () => {
    apiMock.succeedsWith(makeSalesRow());
    await expect(saveSales("prd_1", { period: PAST, values, interval: "1d" }, "co_1")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/company/products/prd_1/sales/2026-11-30T00%3A00%3A00Z",
      method: "PUT",
      data: { unitsSold: 281, revenueCents: 140500, profitCents: 25290, stockInMarket: 3150 },
      actAsCompany: "co_1",
    });
  });

  it("checks the period and numbers before sending", async () => {
    await expect(saveSales("", { period: PAST, values, interval: "1d" })).resolves.toMatchObject(notFound);
    await expect(saveSales("prd_1", { period: PAST, values, interval: "2h" as never })).resolves.toMatchObject({ error: { fields: { period: expect.any(String) } } });
    await expect(saveSales("prd_1", { period: "2026-11-30T05:00:00Z", values, interval: "1d" })).resolves.toMatchObject({ error: { fields: { period: "Choose a day." } } });
    await expect(saveSales("prd_1", { period: 5 as never, values, interval: "1h" })).resolves.toMatchObject({ error: { fields: { period: "Choose a day and an hour." } } });
    await expect(saveSales("prd_1", { period: "2999-01-01T00:00:00Z", values, interval: "1d" })).resolves.toMatchObject({ error: { fields: { period: expect.stringMatching(/ended/) } } });
    await expect(saveSales("prd_1", { period: PAST, values: { ...values, revenue: "x" }, interval: "1d" })).resolves.toMatchObject({ error: { fields: { revenueCents: expect.any(String) } } });
    await expect(saveSales("prd_1", { period: PAST, values: undefined as never, interval: "1d" })).resolves.toMatchObject({ error: { code: "validation_failed" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("explains a locked period", async () => {
    apiMock.failsWith({ code: "period_locked" }, 409);
    await expect(saveSales("prd_1", { period: PAST, values, interval: "1d" })).resolves.toMatchObject({ error: { message: expect.stringMatching(/correction/) } });
  });

  it("uploads a CSV for a preview, then commits it", async () => {
    const form = new FormData();
    await expect(importSales("prd_1", form)).resolves.toMatchObject({ error: { fields: { file: expect.any(String) } } });
    form.set("file", new File(["x"], "sales.xlsx", { type: "application/zip" }));
    await expect(importSales("prd_1", form)).resolves.toMatchObject({ error: { fields: { file: expect.stringMatching(/\.csv/) } } });
    await expect(importSales("", form)).resolves.toMatchObject(notFound);

    apiMock.succeedsWith(makeSalesImport());
    form.set("file", new File(["period\n"], "sales.csv", { type: "text/csv" }));
    await expect(importSales("prd_1", form, "co_1")).resolves.toMatchObject({ ok: true, data: { importId: "imp_3" } });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/company/products/prd_1/sales/import", method: "POST", actAsCompany: "co_1" });
    expect((apiMock.lastCall().data as FormData).get("file")).toBeInstanceOf(File);

    apiMock.succeedsWith(makeSalesImport({ committedAt: "2026-12-02T15:00:00Z" }));
    await expect(commitImport("prd_1", "imp_3")).resolves.toMatchObject({ ok: true, data: { committedAt: "2026-12-02T15:00:00Z" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/sales/import/imp_3/commit", method: "POST", data: undefined });
    await expect(commitImport("prd_1", "")).resolves.toMatchObject({ error: { code: "import_expired" } });
    await expect(commitImport("", "imp_3")).resolves.toMatchObject(notFound);
  });

  it("releases a flagged row with a reason", async () => {
    await expect(releaseSales("prd_1", PAST, " ")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(releaseSales("prd_1", "", "ok")).resolves.toMatchObject(notFound);
    apiMock.succeedsWith(makeSalesRow());
    await releaseSales("prd_1", PAST, " Checked with the shop. ");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/products/prd_1/sales/2026-11-30T00%3A00%3A00Z/release", method: "POST", data: { reason: "Checked with the shop." } });
  });

  it("previews a correction, then sends it as a request or applies it", async () => {
    const input = { period: PAST, values, reason: " Reported twice. ", interval: "1d" as const };
    apiMock.succeedsWith(makeSettlement());
    await expect(previewCorrection("prd_1", input, "co_1")).resolves.toMatchObject({ ok: true, data: { investmentsAffected: 96 } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/company/products/prd_1/requests",
      method: "POST",
      data: { type: "correction", changes: { period: PAST, unitsSold: 281, revenueCents: 140500, profitCents: 25290 }, reason: "Reported twice.", dryRun: true },
      actAsCompany: "co_1",
    });

    apiMock.succeedsWith(makeRequest({ type: "correction" }));
    await expect(requestCorrection("prd_1", input)).resolves.toMatchObject({ ok: true, data: { kind: "request", request: { type: "correction" } } });
    expect(apiMock.lastCall()).toMatchObject({ data: { dryRun: false }, stepUpToken: "stp_1" });

    apiMock.succeedsWith(makeSalesRow());
    await expect(requestCorrection("prd_1", input, "co_1")).resolves.toMatchObject({ ok: true, data: { kind: "applied", row: { unitsSold: 281 } } });
    apiMock.succeedsWith({ done: true });
    await expect(requestCorrection("prd_1", input, "co_1")).resolves.toMatchObject({ ok: true, data: { kind: "applied", row: null } });
  });

  it("checks a correction before sending", async () => {
    const input = { period: PAST, values, reason: "Reported twice.", interval: "1d" as const };
    await expect(previewCorrection("", input)).resolves.toMatchObject(notFound);
    await expect(requestCorrection("", input)).resolves.toMatchObject(notFound);
    await expect(previewCorrection("prd_1", { ...input, interval: "x" as never })).resolves.toMatchObject({ error: { fields: { period: expect.any(String) } } });
    await expect(requestCorrection("prd_1", { ...input, reason: "", period: "nope" })).resolves.toMatchObject({ error: { fields: { reason: expect.any(String), period: expect.any(String) } } });
    await expect(requestCorrection("prd_1", { ...input, values: undefined as never })).resolves.toMatchObject({ error: { code: "validation_failed" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("reads what approving a correction would do", async () => {
    apiMock.succeedsWith(makeSettlement());
    await expect(getCorrectionPreview("req_1")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/requests/req_1/preview", method: "GET", data: undefined });
    await expect(getCorrectionPreview("")).resolves.toMatchObject(notFound);
  });
});

describe("unit value actions", () => {
  useApiMock();
  const formula = { type: "profit_based" as const, startUnitValue: "100", interval: "1h" as const, maxChangePercent: "2", effectiveFrom: "2999-01-01T00:00" };

  it("previews and saves a formula, with a fresh code", async () => {
    apiMock.succeedsWith({ current: [], proposed: [], runningInvestmentsAffected: 3 });
    await expect(previewFormula("prd_1", formula, { marginSet: false })).resolves.toMatchObject({ ok: true, data: { runningInvestmentsAffected: 3 } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/products/prd_1/unit-value-formula/preview",
      method: "POST",
      data: { type: "profit_based", startUnitValue: 100, interval: "1h", maxChangePercent: 2, effectiveFrom: "2999-01-01T00:00:00.000Z" },
    });

    apiMock.succeedsWith(makeFormula());
    await saveFormula("prd_1", { ...formula, reason: " Launch. " }, { marginSet: false });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/products/prd_1/unit-value-formula", method: "PUT", data: { reason: "Launch." }, stepUpToken: "stp_1" });
  });

  it("checks the formula first", async () => {
    await expect(previewFormula("prd_1", { ...formula, type: "revenue_based" }, { marginSet: false })).resolves.toMatchObject({ error: { fields: { type: expect.any(String) } } });
    await expect(saveFormula("prd_1", { ...formula, reason: "" }, undefined as never)).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(previewFormula("", formula, { marginSet: true })).resolves.toMatchObject(notFound);
    await expect(saveFormula("", { ...formula, reason: "x" }, { marginSet: true })).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(0);
  });

  const candle = { o: "121.1", h: "121.6", l: "121", c: "121.2", reason: "Late shop report.", settlePayouts: "yes" as const, usedInPayouts: true };

  it("previews and saves a candle, settling payouts when asked", async () => {
    apiMock.succeedsWith({ preview: makeSettlement(), candles: [makeCandle()] });
    await expect(previewCandle("prd_1", "2026-11-30T00:00:00Z", candle)).resolves.toMatchObject({ ok: true, data: { candles: [{ o: 121.1 }] } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/products/prd_1/candles/2026-11-30T00%3A00%3A00Z",
      method: "PUT",
      data: { o: 121.1, h: 121.6, l: 121, c: 121.2, reason: "Late shop report.", settlePayouts: true, dryRun: true },
    });
    apiMock.succeedsWith(makeSettlement());
    await expect(previewCandle("prd_1", "t", { ...candle, settlePayouts: "no" })).resolves.toMatchObject({ ok: true, data: { candles: [] } });
    expect(apiMock.lastCall().data).toMatchObject({ settlePayouts: false });

    apiMock.succeedsWith(makeCandle({ source: "manual" }));
    await expect(editCandle("prd_1", "t", { ...candle, usedInPayouts: false, settlePayouts: "" })).resolves.toMatchObject({ ok: true, data: { source: "manual" } });
    expect(apiMock.lastCall()).toMatchObject({ data: { settlePayouts: false, dryRun: false }, stepUpToken: "stp_1" });
  });

  it("checks a candle first, and asks about payouts that used it", async () => {
    await expect(previewCandle("prd_1", "t", { ...candle, settlePayouts: "" })).resolves.toMatchObject({ error: { fields: { settlePayouts: expect.any(String) } } });
    await expect(editCandle("prd_1", "t", { ...candle, l: "200", reason: "" })).resolves.toMatchObject({ error: { fields: { l: expect.any(String), reason: expect.any(String) } } });
    await expect(previewCandle("prd_1", "", candle)).resolves.toMatchObject(notFound);
    await expect(editCandle("", "t", candle)).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(0);
  });

  const range = { from: "2026-11-01T00:00", to: "2026-11-02T00:00", reason: "New formula.", settlePayouts: "no" as const };

  it("previews and runs a recalculation", async () => {
    apiMock.succeedsWith({ preview: makeSettlement(), candles: [] });
    await expect(previewRecalculate("prd_1", range)).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/products/prd_1/unit-value/recalculate",
      method: "POST",
      data: { from: "2026-11-01T00:00:00.000Z", to: "2026-11-02T00:00:00.000Z", reason: "New formula.", settlePayouts: false, dryRun: true },
    });
    apiMock.succeedsWith({ recalculated: 24 });
    await expect(recalculate("prd_1", { ...range, settlePayouts: "yes" })).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toMatchObject({ data: { settlePayouts: true, dryRun: false }, stepUpToken: "stp_1" });
  });

  it("checks the range first", async () => {
    await expect(previewRecalculate("prd_1", { ...range, settlePayouts: "" as never, reason: "" })).resolves.toMatchObject({ error: { fields: { settlePayouts: expect.any(String), reason: expect.any(String) } } });
    await expect(recalculate("prd_1", undefined as never)).resolves.toMatchObject({ error: { code: "validation_failed" } });
    await expect(previewRecalculate("", range)).resolves.toMatchObject(notFound);
    await expect(recalculate("", range)).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(0);
  });
});
