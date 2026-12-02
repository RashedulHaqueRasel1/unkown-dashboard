import { apiSearch, listHref, parseListQuery, rangeText } from "@/lib/tables/query";

const allowed = { statuses: ["received", "approved"], sorts: ["receivedAt", "-receivedAt"] };

describe("parseListQuery", () => {
  it("keeps only allowed values", () => {
    expect(parseListQuery({ status: "approved", q: "  sun ", sort: "-receivedAt", cursor: "c1", limit: "50" }, allowed)).toEqual({
      status: "approved",
      q: "sun",
      sort: "-receivedAt",
      cursor: "c1",
      limit: 50,
    });
    expect(parseListQuery({ status: "hacked", sort: "drop", limit: "1000", q: "  " }, allowed)).toEqual({ status: null, q: null, sort: null, cursor: null, limit: 25 });
    expect(parseListQuery({ status: ["approved", "received"] }, allowed).status).toBe("approved");
  });
});

describe("screen filters", () => {
  const withFilters = { ...allowed, filters: { asset: ["USDT", "USDC"], from: (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) } };

  it("keeps only allowed filters, and carries them into links and the API query", () => {
    const query = parseListQuery({ asset: "USDT", from: "yesterday", network: "TRC20" }, withFilters);
    expect(query.filters).toEqual({ asset: "USDT" });
    expect(parseListQuery({ from: "2026-11-01" }, withFilters).filters).toEqual({ from: "2026-11-01" });
    expect(apiSearch({ ...query, cursor: "c1" })).toBe("asset=USDT&cursor=c1&limit=25");
    expect(listHref("/deposits", query, { cursor: "c2" })).toBe("/deposits?asset=USDT&cursor=c2");
    expect(listHref("/deposits", query, { filters: { asset: "" } })).toBe("/deposits");
  });
});

describe("apiSearch", () => {
  it("builds the API's query string", () => {
    expect(apiSearch({ status: "received", q: "sun harvest", sort: "receivedAt", cursor: "c1", limit: 25 })).toBe("status=received&q=sun+harvest&sort=receivedAt&cursor=c1&limit=25");
    expect(apiSearch({ status: null, q: null, sort: null, cursor: null, limit: 100 })).toBe("limit=100");
  });
});

describe("listHref", () => {
  const current = { status: "received", q: "sun", sort: null, cursor: "c2", limit: 25 };

  it("changes a filter and goes back to the first page", () => {
    expect(listHref("/applications", current, { status: "approved" })).toBe("/applications?status=approved&q=sun");
    expect(listHref("/applications", current, { status: null, q: null })).toBe("/applications");
  });

  it("moves to the next page, keeping the filters and page size", () => {
    expect(listHref("/applications", { ...current, limit: 50 }, { cursor: "c3", sort: "-receivedAt" })).toBe("/applications?status=received&q=sun&sort=-receivedAt&cursor=c3&limit=50");
  });
});

describe("rangeText", () => {
  it("says which rows are showing", () => {
    expect(rangeText(25, 312, true)).toBe("1–25 of 312");
    expect(rangeText(3, null, true)).toBe("1–3");
    expect(rangeText(25, 312, false)).toBe("25 shown of 312");
    expect(rangeText(10, null, false)).toBe("10 shown");
    expect(rangeText(0, 0, true)).toBeNull();
  });
});
