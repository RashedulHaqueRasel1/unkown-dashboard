import { countQuery, countTotals } from "@/lib/tables/counts";
import type { ListQuery } from "@/types/shared";

const page = (total: number | null) => ({ ok: true as const, status: 200, data: { data: [], nextCursor: null, total }, durationMs: 1 });

describe("countQuery", () => {
  it("asks for one row with nothing else set, unless changed", () => {
    expect(countQuery()).toEqual({ status: null, q: null, sort: null, cursor: null, limit: 1 });
    expect(countQuery({ status: "stuck", filters: { coin: "USDT" } })).toMatchObject({ status: "stuck", limit: 1, filters: { coin: "USDT" } });
  });
});

describe("countTotals", () => {
  it("answers each tile with its total, or null when it failed, threw or the API doesn't count", async () => {
    const read = jest.fn(async (q: ListQuery) => {
      if (q.status === "broken") return { ok: false as const, status: 500, error: { code: "internal", message: "x" }, durationMs: 1 };
      if (q.status === "throws") throw new Error("network");
      if (q.status === "uncounted") return page(null);
      return page(q.status === "stuck" ? 3 : 19);
    });
    const totals = await countTotals(read as never, { all: {}, stuck: { status: "stuck" }, broken: { status: "broken" }, throws: { status: "throws" }, uncounted: { status: "uncounted" } });
    expect(totals).toEqual({ all: 19, stuck: 3, broken: null, throws: null, uncounted: null });
    expect(read).toHaveBeenCalledWith(expect.objectContaining({ status: "stuck", limit: 1 }));
  });
});
