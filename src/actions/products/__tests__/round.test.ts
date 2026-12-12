import { recordRoundMoney } from "@/actions/products/round";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeRoundProduct } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const NOW = Date.parse("2026-12-20T10:00:00Z");
const input = { amount: "30,000", reference: "0xabc", receivedOn: "2026-12-20", reason: "Funding closed." };

describe("recordRoundMoney", () => {
  useApiMock();

  it("sends round money to the company with a code and a key (A125)", async () => {
    apiMock.succeedsWith(makeRoundProduct());
    await expect(recordRoundMoney("prd_1", "release", input, "key_1", NOW)).resolves.toMatchObject({ ok: true, data: { fundingModel: "round" } });
    expect(apiMock.lastCall()).toMatchObject({
      endpoint: "/admin/products/prd_1/round/release",
      method: "POST",
      data: { amountCents: 3000000, reference: "0xabc", reason: "Funding closed." },
      stepUpToken: "stp_1",
      idempotencyKey: "key_1",
    });
  });

  it("records a repayment without a reason (A126)", async () => {
    apiMock.succeedsWith(makeRoundProduct());
    await recordRoundMoney("prd_1", "repayment", { ...input, reason: "" }, "key_2", NOW);
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/products/prd_1/round/repayment", data: { amountCents: 3000000, receivedAt: "2026-12-20T00:00:00Z" } });
  });

  it("checks before calling the API", async () => {
    await expect(recordRoundMoney("", "release", input, "k", NOW)).resolves.toMatchObject({ error: { code: "not_found" } });
    await expect(recordRoundMoney("prd_1", "other" as never, input, "k", NOW)).resolves.toMatchObject({ error: { fields: { kind: expect.any(String) } } });
    await expect(recordRoundMoney("prd_1", "release", { ...input, reason: "" }, "k", NOW)).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(recordRoundMoney("prd_1", "release", {} as never, "k", NOW)).resolves.toMatchObject({ error: { fields: { amount: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(0);
  });
});
