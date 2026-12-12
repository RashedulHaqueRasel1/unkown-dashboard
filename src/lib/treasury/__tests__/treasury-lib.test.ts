import { parseListQuery } from "@/lib/tables/query";
import {
  emptyReceived,
  emptyReserve,
  emptySent,
  receivedErrors,
  reserveErrors,
  sentErrors,
  toCompanyReceived,
  toCompanySent,
  toReserveMove,
} from "@/lib/treasury/form";
import { RESERVE_MOVES, accountLabel, isReversible, ledgerType } from "@/lib/treasury/labels";
import { LEDGER_QUERY, ledgerSearch } from "@/lib/treasury/query";

const NOW = Date.parse("2026-12-02T10:00:00Z");

describe("treasury labels", () => {
  it("names accounts and entry types", () => {
    expect(accountLabel("reserve_fund")).toBe("Reserve fund");
    expect(accountLabel("product_pool:prd_1")).toBe("Product pool (prd_1)");
    expect(accountLabel("company:co_1")).toBe("Company (co_1)");
    expect(accountLabel("mystery_box")).toBe("Mystery box");
    expect(ledgerType("company_sent")).toBe("Sent to company");
    expect(ledgerType("transaction_fee")).toBe("Transaction fee");
    expect(RESERVE_MOVES.withdraw.path).toBe("/admin/treasury/reserve/withdraw");
  });

  it("lets only entries made by hand be reversed, once", () => {
    expect(isReversible({ type: "reserve_top_up", reversesId: null })).toBe(true);
    expect(isReversible({ type: "revenue_transfer", reversesId: null })).toBe(true);
    expect(isReversible({ type: "company_received", reversesId: null })).toBe(true);
    expect(isReversible({ type: "payout_profit", reversesId: null })).toBe(false);
    expect(isReversible({ type: "reversal", reversesId: "led_1" })).toBe(false);
  });
});

describe("ledger query", () => {
  it("keeps allowed filters and sends dates as whole UTC days", () => {
    const query = parseListQuery({ account: "reserve_fund", type: "company_sent", companyId: "co_1", from: "2026-11-01", to: "2026-11-02", status: "x" }, LEDGER_QUERY);
    expect(query.status).toBeNull();
    expect(ledgerSearch(query)).toBe("account=reserve_fund&type=company_sent&companyId=co_1&limit=25&from=2026-11-01T00%3A00%3A00Z&to=2026-11-02T23%3A59%3A59Z");
    expect(ledgerSearch({ ...query, filters: undefined })).toBe("limit=25");
    expect(parseListQuery({ account: "my_pocket", type: "gift" }, LEDGER_QUERY).filters).toEqual({});
  });
});

describe("reserve form", () => {
  it("checks the amount and reference", () => {
    expect(reserveErrors({ ...emptyReserve(), amount: "50,000", reference: "Owner transfer" })).toEqual({});
    expect(reserveErrors(emptyReserve())).toEqual({ amount: expect.any(String), reference: expect.any(String) });
    expect(reserveErrors({ ...emptyReserve(), amount: "5", reference: "x".repeat(201) }).reference).toMatch(/under 200/);
  });

  it("sends `to` only when moving revenue", () => {
    const input = { amount: "$50,000", reference: " Owner ", reason: " Top up. ", to: "outside" as const, network: "TRC20" as const, txHash: " " + "a".repeat(64) };
    expect(toReserveMove("top_up", input)).toEqual({ amountCents: 5000000, reference: "Owner", reason: "Top up." });
    expect(toReserveMove("revenue_transfer", input)).toEqual({ amountCents: 5000000, reference: "Owner", reason: "Top up.", to: "outside" });
    expect(toReserveMove("withdraw", { ...input, amount: "x" })).toMatchObject({ amountCents: 0 });
    expect(toReserveMove("top_up", input, true)).toEqual({ network: "TRC20", txHash: "a".repeat(64), reason: "Top up." });
    expect(toReserveMove("withdraw", input, true)).toMatchObject({ amountCents: 5000000 });
  });

  it("asks for a TXID, not an amount, when the reserve is added by transaction", () => {
    expect(reserveErrors({ ...emptyReserve(), txHash: "a".repeat(64) }, true)).toEqual({});
    expect(reserveErrors(emptyReserve(), true)).toEqual({ txHash: expect.stringMatching(/TRON/) });
    expect(reserveErrors({ ...emptyReserve(), network: "ERC20" as never }, true)).toEqual({ network: expect.any(String) });
  });
});

describe("money sent to a company", () => {
  const good = { ...emptySent(NOW), productId: "prd_1", amount: "30,000", address: " TXYZ ", txHash: " 9f2c ", reason: " First funding. " };

  it("starts on today and checks every field", () => {
    expect(emptySent(NOW).sentOn).toBe("2026-12-02");
    expect(sentErrors(good, NOW)).toEqual({});
    expect(sentErrors({ ...emptySent(NOW), asset: "BTC", network: "SOL", sentOn: "" }, NOW)).toEqual({
      amount: expect.any(String),
      asset: expect.any(String),
      network: expect.any(String),
      address: expect.any(String),
      txHash: expect.any(String),
      sentOn: expect.any(String),
    });
    expect(sentErrors({ ...good, sentOn: "2026-12-03" }, NOW).sentOn).toMatch(/future/);
  });

  it("records the day as midnight UTC", () => {
    expect(toCompanySent(good)).toEqual({ productId: "prd_1", amountCents: 3000000, asset: "USDT", network: "TRC20", address: "TXYZ", txHash: "9f2c", sentAt: "2026-12-02T00:00:00Z", reason: "First funding." });
    expect(toCompanySent({ ...good, productId: "", amount: "?" })).toMatchObject({ productId: null, amountCents: 0 });
  });
});

describe("profit share received", () => {
  const good = emptyReceived(NOW, { amount: "186", periodFrom: "2026-11-17", periodTo: "2026-11-24", txHash: "4b1e" });

  it("needs a hash for crypto, a reference otherwise", () => {
    expect(receivedErrors(good, NOW)).toEqual({});
    expect(receivedErrors({ ...good, txHash: "", asset: "x" }, NOW)).toEqual({ txHash: expect.any(String), asset: expect.any(String) });
    expect(receivedErrors({ ...good, byCrypto: false }, NOW)).toEqual({ reference: expect.any(String) });
    expect(receivedErrors({ ...good, byCrypto: false, reference: "Bank ref 88" }, NOW)).toEqual({});
  });

  it("checks the period and the day", () => {
    expect(receivedErrors({ ...good, periodFrom: "", periodTo: "" }, NOW)).toEqual({ periodFrom: expect.any(String), periodTo: expect.any(String) });
    expect(receivedErrors({ ...good, periodTo: "2026-11-10" }, NOW).periodTo).toMatch(/before the first/);
    expect(receivedErrors({ ...good, periodFrom: "", periodTo: "2026-11-10" }, NOW)).toEqual({ periodFrom: expect.any(String) });
    expect(receivedErrors({ ...good, amount: "0", receivedOn: "2027-01-01" }, NOW)).toEqual({ amount: expect.any(String), receivedOn: expect.any(String) });
  });

  it("sends coin fields only for crypto", () => {
    expect(toCompanyReceived({ ...good, reason: " " })).toEqual({
      productId: null,
      amountCents: 18600,
      periodFrom: "2026-11-17T00:00:00Z",
      periodTo: "2026-11-24T00:00:00Z",
      asset: "USDT",
      network: "TRC20",
      txHash: "4b1e",
      reference: null,
      receivedAt: "2026-12-02T00:00:00Z",
      reason: null,
    });
    expect(toCompanyReceived({ ...good, reference: " r1 " }).reference).toBe("r1");
    expect(toCompanyReceived({ ...good, byCrypto: false, reference: " Bank 88 ", productId: "prd_1", amount: "x", reason: "Late." })).toMatchObject({
      productId: "prd_1",
      amountCents: 0,
      asset: null,
      network: null,
      txHash: null,
      reference: "Bank 88",
      reason: "Late.",
    });
  });
});
