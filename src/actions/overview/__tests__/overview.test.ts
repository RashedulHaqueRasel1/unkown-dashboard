import { readOverview, recordExpense } from "@/actions/overview/overview";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeLedgerEntry, makeOverview } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "step-token") }));

const form = { amount: "250", category: "servers", paidFrom: "platform_revenue", spentOn: "2026-12-01", reference: "INV-9", reason: "Hosting for December" } as const;

describe("overview actions", () => {
  useApiMock();

  it("reads the overview for a filter, and today for an unknown one", async () => {
    apiMock.succeedsWith(makeOverview());
    await expect(readOverview("7d")).resolves.toMatchObject({ ok: true, data: { version: 7 } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/overview?range=7d", method: "GET", data: undefined });
    apiMock.succeedsWith(makeOverview());
    await readOverview("1y" as never);
    expect(apiMock.lastCall()?.endpoint).toBe("/admin/overview?range=today");
  });

  it("records an expense with a code and the attempt's key", async () => {
    apiMock.succeedsWith(makeLedgerEntry({ type: "expense", amountCents: 25000 }));
    await expect(recordExpense({ ...form }, "key-1")).resolves.toMatchObject({ ok: true, data: { amountCents: 25000 } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/treasury/expenses",
      method: "POST",
      data: { amountCents: 25000, category: "servers", paidFrom: "platform_revenue", spentAt: "2026-12-01T06:00:00.000Z", reference: "INV-9", reason: "Hosting for December" },
      idempotencyKey: "key-1",
      stepUpToken: "step-token",
    });
  });

  it("checks the form before asking the API", async () => {
    const calls = apiMock.callCount();
    const res = await recordExpense({ ...form, amount: "", category: "travel" as never, paidFrom: "bank" as never, reason: "" }, "key-2");
    expect(res).toMatchObject({ ok: false, error: { code: "validation_failed" } });
    if (!res.ok) expect(Object.keys(res.error.fields ?? {}).sort()).toEqual(["amount", "reason"]);
    expect(apiMock.callCount()).toBe(calls);
  });
});
