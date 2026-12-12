import { overview } from "@/lib/api/schemas/overview";
import { makeOverview } from "@/test/factories";

describe("overview decoder", () => {
  it("reads the whole answer", () => {
    const data = makeOverview();
    expect(overview(JSON.parse(JSON.stringify(data)))).toEqual({ ok: true, value: data });
  });

  it("drops broken rows, fills what the screen can do without, and fails on missing money", () => {
    type Loose = { companies: unknown[]; period: Record<string, unknown>; money: Record<string, unknown> };
    const raw = JSON.parse(JSON.stringify(makeOverview())) as Loose;
    raw.companies.push({ companyId: "co_2" });
    delete raw.period.expensesByCategory;
    raw.money.reserveState = "unknown";
    const res = overview(raw);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.companies).toHaveLength(1);
      expect(res.value.period.expensesByCategory).toEqual([]);
      expect(res.value.money.reserveState).toBe("ok");
    }
    delete raw.money.reserveFundCents;
    expect(overview(raw)).toMatchObject({ ok: false, path: "$.money.reserveFundCents" });
  });
});
