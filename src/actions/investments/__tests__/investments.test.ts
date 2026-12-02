import { cancelInvestment, previewPayout, runPayout, setAutoRenew } from "@/actions/investments/investments";
import { approveKycNow, fakeDeposit, generateSales, matureNow, payOutNow } from "@/actions/investments/test-controls";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeInvestment, makePayoutPreview } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const notFound = { ok: false, error: { code: "not_found" } };

describe("investment actions", () => {
  useApiMock();

  it("previews a payout without a code, then runs it with a code and a key", async () => {
    apiMock.succeedsWith({ calculation: makePayoutPreview() });
    await expect(previewPayout("inv_1", { useLatestData: true, reason: " No sales on 30 Nov. " })).resolves.toMatchObject({ ok: true, data: { payoutCents: 101950 } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investments/inv_1/payout", method: "POST", data: { useLatestData: true, reason: "No sales on 30 Nov.", dryRun: true } });

    apiMock.succeedsWith(makeInvestment({ status: "paid_out" }));
    await expect(runPayout("inv_1", { useLatestData: false, reason: "Data in." }, "key_1")).resolves.toMatchObject({ ok: true, data: { status: "paid_out" } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/investments/inv_1/payout",
      method: "POST",
      data: { useLatestData: false, reason: "Data in." },
      stepUpToken: "stp_1",
      idempotencyKey: "key_1",
    });
  });

  it("refuses a payout without a reason or an id, and explains one not calculating", async () => {
    const calls = apiMock.callCount();
    await expect(previewPayout("inv_1", { useLatestData: true, reason: "" })).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(runPayout("inv_1", { useLatestData: true, reason: " " }, "k")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(previewPayout("", { useLatestData: true, reason: "x" })).resolves.toMatchObject(notFound);
    await expect(runPayout("", { useLatestData: true, reason: "x" }, "k")).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(calls);
    apiMock.failsWith({ code: "not_calculating" }, 409);
    await expect(runPayout("inv_1", { useLatestData: "yes" as never, reason: "x" }, "k")).resolves.toMatchObject({ error: { message: expect.stringMatching(/isn't waiting for its payout/) } });
    expect(apiMock.lastCall().data).toEqual({ useLatestData: false, reason: "x" });
  });

  it("cancels with a code and changes auto-renew", async () => {
    apiMock.succeedsWith(makeInvestment({ status: "cancelled" }));
    await expect(cancelInvestment("inv_1", " Wrong product. ")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investments/inv_1/cancel", method: "POST", data: { reason: "Wrong product." }, stepUpToken: "stp_1" });
    await expect(cancelInvestment("inv_1", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(cancelInvestment("", "x")).resolves.toMatchObject(notFound);
    apiMock.failsWith({ code: "not_active" }, 409);
    await expect(cancelInvestment("inv_1", "x")).resolves.toMatchObject({ error: { message: expect.stringMatching(/isn't running/) } });

    apiMock.succeedsWith(makeInvestment({ autoRenew: false }));
    await expect(setAutoRenew("inv_1", false, " Asked by phone. ")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investments/inv_1", method: "PATCH", data: { autoRenew: false, reason: "Asked by phone." } });
    await expect(setAutoRenew("inv_1", true, "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(setAutoRenew("", true, "x")).resolves.toMatchObject(notFound);
  });
});

describe("test controls", () => {
  useApiMock();

  it("matures and pays out now", async () => {
    apiMock.succeedsWith({});
    await expect(matureNow("inv_1")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/test/investments/inv_1/mature", method: "POST", data: {} });
    await payOutNow("inv_1", { endUnitValue: "" });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/test/investments/inv_1/pay-out-now", method: "POST", data: {} });
    await payOutNow("inv_1", { endUnitValue: " 118.5 " });
    expect(apiMock.lastCall().data).toEqual({ endUnitValue: 118.5 });
    await expect(payOutNow("inv_1", { endUnitValue: "-3" })).resolves.toMatchObject({ error: { fields: { endUnitValue: expect.any(String) } } });
    await expect(payOutNow("inv_1", undefined as never)).resolves.toMatchObject({ ok: true });
  });

  it("makes a fake deposit, sales data and approves an identity check", async () => {
    apiMock.succeedsWith({});
    await fakeDeposit("inv_u_1", { asset: "USDT", network: "TRC20", amount: "1,000" });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/test/investors/inv_u_1/fake-deposit", method: "POST", data: { asset: "USDT", network: "TRC20", amountCents: 100000 } });
    await expect(fakeDeposit("inv_u_1", undefined as never)).resolves.toMatchObject({ error: { fields: { asset: expect.any(String), amount: expect.any(String) } } });
    await generateSales("prd_1", { days: "30", averageRevenue: "500" });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/test/products/prd_1/generate-sales", method: "POST", data: { days: 30, averageRevenueCents: 50000 } });
    await expect(generateSales("prd_1", undefined as never)).resolves.toMatchObject({ error: { fields: { days: expect.any(String) } } });
    await approveKycNow("inv_u_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/test/kyc/inv_u_1/approve", method: "POST", data: {} });
  });

  it("refuses without an id, and passes on production's 404", async () => {
    for (const run of [() => matureNow(""), () => payOutNow("", { endUnitValue: "" }), () => fakeDeposit("", { asset: "", network: "", amount: "" }), () => generateSales("", { days: "", averageRevenue: "" }), () => approveKycNow("")]) {
      await expect(run()).resolves.toMatchObject(notFound);
    }
    apiMock.failsWith({ code: "not_found", message: "Not found." }, 404);
    await expect(matureNow("inv_1")).resolves.toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
