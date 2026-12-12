import { isApiConfigured } from "@/lib/api/config";
import { getQuestions, getUpdates } from "@/lib/api/content-data";
import { getCandles, getFormula, getSales } from "@/lib/api/sales-data";
import { productUpdate, question } from "@/lib/api/schemas/content";
import { adminCandles, candlePreview, salesImport, salesList, salesRow, unitValueFormula } from "@/lib/api/schemas/sales";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeCandle, makeFormula, makeQuestion, makeSalesImport, makeSalesRow, makeSettlement, makeUpdate } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

describe("sales and content reads", () => {
  useApiMock();

  it("reads sales for a range, as the company when asked", async () => {
    apiMock.succeedsWith({ data: [makeSalesRow()], nextCursor: "c2", status: { lastPeriod: "2026-12-01T00:00:00Z", expectedBy: null, late: true } });
    await expect(getSales("prd_1", "2026-11-01T00:00:00Z", "2026-12-01T00:00:00Z", "c1", "co_1")).resolves.toMatchObject({ ok: true, data: { nextCursor: "c2", status: { late: true } } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/sales?from=2026-11-01T00%3A00%3A00Z&to=2026-12-01T00%3A00%3A00Z&cursor=c1", actAsCompany: "co_1" });
    await getSales("prd_1", "a", "b", null);
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/sales?from=a&to=b" });
  });

  it("reads the formula and candles", async () => {
    apiMock.succeedsWith(makeFormula());
    await expect(getFormula("prd_1", "co_1")).resolves.toMatchObject({ ok: true, data: { type: "profit_based" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/unit-value-formula", actAsCompany: "co_1" });
    apiMock.succeedsWith({ data: [makeCandle()], nextCursor: null });
    await expect(getCandles("prd_1", "a", "b")).resolves.toMatchObject({ ok: true, data: [{ c: 121.38 }] });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/candles?from=a&to=b" });
  });

  it("reads updates and questions with filters", async () => {
    apiMock.succeedsWith([makeUpdate()]);
    await expect(getUpdates("prd_1", "co_1")).resolves.toMatchObject({ ok: true, data: [{ id: "upd_1" }] });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/updates", actAsCompany: "co_1" });
    apiMock.succeedsWith({ data: [makeQuestion()], nextCursor: null });
    await expect(getQuestions({ status: "unanswered", productId: "prd_1" })).resolves.toMatchObject({ ok: true, data: [{ id: "q_1" }] });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/questions?status=unanswered&productId=prd_1" });
    await getQuestions({ status: null }, "co_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/questions", actAsCompany: "co_1" });
  });
});

describe("sales and content decoders", () => {
  it("reads a sales list, defaulting a missing status", () => {
    expect(salesList({ data: [], nextCursor: null })).toEqual({ ok: true, value: { data: [], nextCursor: null, status: { lastPeriod: null, expectedBy: null, late: false } } });
    expect(salesRow({ ...makeSalesRow(), flag: { code: "new_flag", message: "Check." } })).toMatchObject({ ok: true, value: { flag: { code: "unusual_value" } } });
    expect(salesRow({ ...makeSalesRow(), revenueCents: 1.5 })).toMatchObject({ ok: false, path: "$.revenueCents" });
    // A row loaded by a script has no person behind it.
    expect(salesRow({ ...makeSalesRow(), enteredBy: null })).toMatchObject({ ok: true, value: { enteredBy: null } });
  });

  it("reads an import, with warnings and committedAt optional", () => {
    const { committedAt, summary, ...rest } = makeSalesImport();
    void committedAt;
    const { warnings, ...plain } = summary;
    void warnings;
    expect(salesImport({ ...rest, summary: plain })).toMatchObject({ ok: true, value: { committedAt: null, summary: { warnings: 0 } } });
  });

  it("reads a formula without history, and candle lists either way", () => {
    const { history, ...f } = makeFormula();
    void history;
    expect(unitValueFormula(f)).toMatchObject({ ok: true, value: { history: [] } });
    expect(adminCandles([{ t: "2026-11-30T00:00:00Z", o: 1, h: 1, l: 1, c: 1, editedBy: null }])).toMatchObject({ ok: true, value: [{ source: "formula", usedInPayouts: false }] });
    expect(adminCandles("nope")).toMatchObject({ ok: false });
  });

  it("reads a candle preview wrapped or bare", () => {
    expect(candlePreview({ preview: makeSettlement() })).toMatchObject({ ok: true, value: { candles: [] } });
    expect(candlePreview({ ...makeSettlement(), candles: [makeCandle(), { bad: true }] })).toMatchObject({ ok: true, value: { candles: [{ t: "2026-11-30T00:00:00Z" }] } });
    expect(candlePreview(makeSettlement())).toMatchObject({ ok: true, value: { candles: [] } });
    expect(candlePreview({ nope: 1 })).toMatchObject({ ok: false });
  });

  it("reads updates and questions with optional fields", () => {
    const { hidden, ...u } = makeUpdate();
    void hidden;
    expect(productUpdate(u)).toMatchObject({ ok: true, value: { hidden: false } });
    const { productName, hidden: h, ...q } = makeQuestion({ answer: { body: "Sylhet.", answeredAt: "2026-11-21T15:00:00Z", editedAt: null, by: null, hidden: false } });
    void productName;
    void h;
    expect(question({ ...q, answer: { body: "Sylhet.", answeredAt: "2026-11-21T15:00:00Z" } })).toMatchObject({
      ok: true,
      value: { productName: null, hidden: false, answer: { editedAt: null, by: null, hidden: false } },
    });
  });
});
