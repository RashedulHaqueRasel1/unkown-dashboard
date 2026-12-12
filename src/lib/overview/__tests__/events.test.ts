import { EVENT_TEXT, upcomingEvents } from "@/lib/overview/events";
import { makeOverview } from "@/test/factories";

const NOW = Date.parse("2026-12-10T15:30:00Z");
const round = { productId: "p", name: "Tea", companyName: "Leaf", plan: "low_risk", status: "live", at: "2026-12-12T00:00:00Z", poolCents: 2500, targetCapCents: 10000 };

describe("upcomingEvents", () => {
  it("merges every clock, soonest first, with what each card shows", () => {
    const c = {
      closing: [{ ...round, productId: "c1", at: "2026-12-14T00:00:00Z" }],
      payouts: [{ ...round, productId: "p1", at: "2026-12-30T00:00:00Z", plan: "odd_plan" }],
      opening: [{ ...round, productId: "o1", at: "2026-12-11T00:00:00Z", plan: "high_risk", targetCapCents: 0 }, { ...round, productId: "o2", at: null }],
      slots: [{ investmentId: "i1", name: "Bamboo", username: "demo", slotHours: 8, amountCents: 44000, at: "2026-12-10T23:00:00Z" }, { investmentId: "i2", name: "Bamboo", username: "demo", slotHours: null, amountCents: 100, at: "2026-12-10T15:00:00Z" }],
    };
    const events = upcomingEvents(c, NOW);
    expect(events.map((e) => e.key)).toEqual(["slot-i1", "opening-o1", "closing-c1", "payout-p1"]);
    expect(events[0]).toMatchObject({ kind: "slot", href: null, raised: null, subtitle: "demo · 8h slot · $440.00" });
    expect(events[1]).toMatchObject({ subtitle: "Leaf · High risk", raised: null, href: "/products/o1" });
    expect(events[2]).toMatchObject({ raised: 25 });
    expect(events[3]).toMatchObject({ raised: null, subtitle: "Leaf · odd_plan" });
    expect(upcomingEvents(c, NOW, 2)).toHaveLength(2);
  });

  it("keeps a slot without hours plain, and is empty when nothing runs", () => {
    const c = makeOverview().countdowns;
    expect(upcomingEvents({ ...c, closing: [], payouts: [], opening: [], slots: [{ investmentId: "i", name: "B", username: "u", slotHours: null, amountCents: 100, at: "2026-12-11T00:00:00Z" }] }, NOW)[0].subtitle).toBe("u · $1.00");
    expect(upcomingEvents({ closing: [], payouts: [], opening: [], slots: [] }, NOW)).toEqual([]);
    expect(Object.keys(EVENT_TEXT)).toEqual(["closing", "payout", "opening", "slot"]);
  });
});
