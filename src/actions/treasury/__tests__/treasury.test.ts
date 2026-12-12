import { moveReserve, recordCompanyReceived, recordCompanySent, reverseEntry } from "@/actions/treasury/treasury";
import { emptyReceived, emptySent } from "@/lib/treasury/form";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeLedgerEntry } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const notFound = { ok: false, error: { code: "not_found" } };
const NOW = Date.now();

describe("reserve and revenue", () => {
  useApiMock();
  const input = { amount: "50,000", reference: "Owner transfer", reason: "Top up.", to: "outside" as const, network: "TRC20" as const, txHash: "" };

  it("tops up, takes out and moves revenue with a code and a key", async () => {
    apiMock.succeedsWith(makeLedgerEntry());
    await expect(moveReserve("top_up", input, "key_1")).resolves.toMatchObject({ ok: true, data: { amountCents: 5000000 } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/treasury/reserve/top-up",
      method: "POST",
      data: { amountCents: 5000000, reference: "Owner transfer", reason: "Top up." },
      stepUpToken: "stp_1",
      idempotencyKey: "key_1",
    });
    await moveReserve("withdraw", input, "k");
    expect(apiMock.lastCall().endpoint).toBe("/admin/treasury/reserve/withdraw");
    await moveReserve("revenue_transfer", input, "k");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/treasury/revenue/transfer", data: { to: "outside" } });
    await moveReserve("revenue_transfer", { ...input, to: "somewhere" as never }, "k");
    expect(apiMock.lastCall().data).toMatchObject({ to: "reserve_fund" });
  });

  it("checks fields before the API, and explains a short balance", async () => {
    const calls = apiMock.callCount();
    await expect(moveReserve("top_up", undefined as never, "k")).resolves.toMatchObject({ error: { fields: { amount: expect.any(String), reference: expect.any(String), reason: expect.any(String) } } });
    await expect(moveReserve("gift" as never, input, "k")).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(calls);
    apiMock.failsWith({ code: "insufficient_balance" }, 422);
    await expect(moveReserve("withdraw", input, "k")).resolves.toMatchObject({ error: { message: expect.stringMatching(/isn't that much/) } });
  });

  it("tops up by TXID when crypto is on: the amount comes from the chain", async () => {
    const calls = apiMock.callCount();
    await expect(moveReserve("top_up", input, "k", true)).resolves.toMatchObject({ error: { fields: { txHash: expect.stringMatching(/TRON/) } } });
    await expect(moveReserve("top_up", { ...input, network: "BEP20", txHash: "a".repeat(10) }, "k", true)).resolves.toMatchObject({ error: { fields: { txHash: expect.stringMatching(/BEP-20/) } } });
    expect(apiMock.callCount()).toBe(calls);
    apiMock.succeedsWith(makeLedgerEntry());
    await moveReserve("top_up", { ...input, network: "BEP20", txHash: ` 0x${"a".repeat(64)} ` }, "key_2", true);
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/treasury/reserve/top-up", data: { network: "BEP20", txHash: `0x${"a".repeat(64)}`, reason: "Top up." } });
    // Taking out still records an amount
    await moveReserve("withdraw", input, "k", true);
    expect(apiMock.lastCall().data).toMatchObject({ amountCents: 5000000 });
  });
});

describe("company funding", () => {
  useApiMock();

  it("records money sent", async () => {
    apiMock.succeedsWith(makeLedgerEntry({ type: "company_sent" }));
    const sent = { ...emptySent(NOW), productId: "prd_1", amount: "30,000", address: "TXYZ", txHash: "9f2c", reason: "First funding." };
    await expect(recordCompanySent("co_1", sent, "key_2")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toMatchObject({
      endpoint: "/admin/companies/co_1/funding/sent",
      method: "POST",
      data: { productId: "prd_1", amountCents: 3000000, txHash: "9f2c", reason: "First funding." },
      stepUpToken: "stp_1",
      idempotencyKey: "key_2",
    });
    await expect(recordCompanySent("co_1", { ...sent, reason: "" }, "k")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(recordCompanySent("co_1", null as never, "k")).resolves.toMatchObject({ error: { fields: { amount: expect.any(String), sentOn: expect.any(String) } } });
    await expect(recordCompanySent("", sent, "k")).resolves.toMatchObject(notFound);
  });

  it("records profit share received, the reason optional", async () => {
    apiMock.succeedsWith(makeLedgerEntry({ type: "company_received" }));
    const received = emptyReceived(NOW, { amount: "186", periodFrom: "2026-11-17", periodTo: "2026-11-24", byCrypto: false, reference: "Bank 88" });
    await expect(recordCompanyReceived("co_1", received, "key_3")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toMatchObject({
      endpoint: "/admin/companies/co_1/funding/received",
      data: { amountCents: 18600, txHash: null, reference: "Bank 88", reason: null },
      idempotencyKey: "key_3",
    });
    await expect(recordCompanyReceived("co_1", { ...received, reference: "" }, "k")).resolves.toMatchObject({ error: { fields: { reference: expect.any(String) } } });
    await expect(recordCompanyReceived("", received, "k")).resolves.toMatchObject(notFound);
  });
});

describe("reversing an entry", () => {
  useApiMock();

  it("adds an opposite entry with a reason and a code", async () => {
    apiMock.succeedsWith(makeLedgerEntry({ type: "reversal", reversesId: "led_1" }));
    await expect(reverseEntry("led_1", " Typed twice. ")).resolves.toMatchObject({ ok: true, data: { reversesId: "led_1" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/treasury/entries/led_1/reverse", method: "POST", data: { reason: "Typed twice." }, stepUpToken: "stp_1" });
    await expect(reverseEntry("led_1", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(reverseEntry("", "x")).resolves.toMatchObject(notFound);
  });
});
