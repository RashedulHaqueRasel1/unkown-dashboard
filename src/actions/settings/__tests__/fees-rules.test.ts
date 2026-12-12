import { updateFees } from "@/actions/settings/fees";
import { updateRules } from "@/actions/settings/rules";
import { feeInput } from "@/lib/settings/fees";
import { ruleInput } from "@/lib/settings/rules";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeFees, makeRules } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const current = makeFees().current;

describe("updateFees", () => {
  useApiMock();

  it("sends the new rates from a later day, with a reason and a code", async () => {
    apiMock.succeedsWith(makeFees({ scheduled: { transactionFeePercent: 3, withdrawalFeePercent: 2.5, effectiveFrom: "2027-01-01T00:00:00Z" } }));
    const input = { ...feeInput(current, Date.now()), transactionFeePercent: "3", startDate: "2099-01-01", reason: "New pricing." };
    await expect(updateFees(input, current)).resolves.toMatchObject({ ok: true, data: { scheduled: { transactionFeePercent: 3 } } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/settings/fees",
      method: "PUT",
      data: { transactionFeePercent: 3, withdrawalFeePercent: 2.5, effectiveFrom: "2098-12-31T18:00:00.000Z", reason: "New pricing." },
      stepUpToken: "stp_1",
    });
  });

  it("starts now when asked", async () => {
    apiMock.succeedsWith(makeFees());
    await updateFees({ ...feeInput(current, Date.now()), starts: "now", withdrawalFeePercent: "2", reason: "Lower." }, current);
    expect(apiMock.lastCall().data).toMatchObject({ withdrawalFeePercent: 2, effectiveFrom: expect.stringMatching(/^\d{4}-\d\d-\d\dT/) });
  });

  it("checks the fields before the API", async () => {
    const calls = apiMock.callCount();
    await expect(updateFees(undefined as never, undefined as never)).resolves.toMatchObject({
      ok: false,
      error: { fields: { transactionFeePercent: expect.any(String), withdrawalFeePercent: expect.any(String), startDate: expect.any(String), reason: expect.any(String) } },
    });
    await expect(updateFees({ ...feeInput(current, Date.now()), starts: "now", reason: "Same." }, current)).resolves.toMatchObject({ error: { fields: { transactionFeePercent: expect.stringMatching(/rates now/) } } });
    expect(apiMock.callCount()).toBe(calls);
  });
});

describe("updateRules", () => {
  useApiMock();

  it("sends every rule with a reason and a code", async () => {
    apiMock.succeedsWith(makeRules({ cancelWindowMinutes: 30 }));
    await expect(updateRules({ ...ruleInput(makeRules()), cancelWindowMinutes: "30", reason: "Longer window." })).resolves.toMatchObject({ ok: true, data: { cancelWindowMinutes: 30 } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/settings/rules",
      method: "PUT",
      data: { ...makeRules(), cancelWindowMinutes: 30, reason: "Longer window." },
      stepUpToken: "stp_1",
    });
  });

  it("checks the fields before the API", async () => {
    const calls = apiMock.callCount();
    await expect(updateRules({ ...ruleInput(makeRules()), unusualValueFactor: "0" })).resolves.toMatchObject({ error: { fields: { unusualValueFactor: expect.any(String), reason: expect.any(String) } } });
    await expect(updateRules(null as never)).resolves.toMatchObject({ error: { fields: { cancelWindowMinutes: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(calls);
  });
});
