import { pageInfo } from "@/lib/tables/query";

const rows = (n: number) => Array.from({ length: n }, (_, i) => i);

describe("pageInfo", () => {
  it("numbers a positional page and points back", () => {
    expect(pageInfo({ data: rows(25), nextCursor: "n", total: 312, offset: 25, prevCursor: "p" }, { cursor: "c", limit: 25 })).toEqual({
      range: "26–50",
      of: 312,
      current: 2,
      pages: 13,
      previous: "first",
    });
    expect(pageInfo({ data: rows(25), nextCursor: "n", total: 312, offset: 75, prevCursor: "p50" }, { cursor: "c", limit: 25 })).toMatchObject({ current: 4, previous: "p50" });
  });

  it("knows the first page without an offset, and has nothing to say for an empty list", () => {
    expect(pageInfo({ data: rows(3), nextCursor: null, total: 3 }, { cursor: null, limit: 25 })).toEqual({ range: "1–3", of: 3, current: 1, pages: 1, previous: null });
    expect(pageInfo({ data: [], nextCursor: null, total: 0 }, { cursor: null, limit: 25 })).toBeNull();
  });

  it("falls back to a count on later pages of a list without offsets", () => {
    expect(pageInfo({ data: rows(10), nextCursor: null, total: null }, { cursor: "k", limit: 25 })).toEqual({ range: "10 shown", of: null, current: null, pages: null, previous: "first" });
    expect(pageInfo({ data: rows(5), nextCursor: null, total: null, prevCursor: "pp" }, { cursor: "k", limit: 25 })?.previous).toBe("pp");
  });

  it("says 0 for a page past the end", () => {
    expect(pageInfo({ data: [], nextCursor: null, total: 10, offset: 50, prevCursor: "x" }, { cursor: "c", limit: 25 })).toMatchObject({ range: "0", current: 3 });
  });
});
