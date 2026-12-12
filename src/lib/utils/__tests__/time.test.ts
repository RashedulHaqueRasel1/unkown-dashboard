import { fromZoneInput, toZoneInput, zoneDay, zoneDayStart } from "@/lib/utils/time";

describe("Bangladesh time", () => {
  it("shows a UTC moment as Bangladesh time in an input, and reads it back", () => {
    expect(toZoneInput("2026-12-08T21:27:00Z")).toBe("2026-12-09T03:27");
    expect(fromZoneInput("2026-12-09T03:27")).toBe("2026-12-08T21:27:00.000Z");
    expect(fromZoneInput(toZoneInput("2026-12-31T23:59:00Z")!)).toBe("2026-12-31T23:59:00.000Z");
  });

  it("is empty or null for what isn't a date and time", () => {
    expect(toZoneInput(null)).toBe("");
    expect(toZoneInput("soon")).toBe("");
    expect(fromZoneInput("")).toBeNull();
    expect(fromZoneInput("2026-12-09")).toBeNull();
    expect(fromZoneInput("2026-02-30T10:00")).toBeNull();
  });

  it("knows the Bangladesh day, which starts at 18:00 UTC the day before", () => {
    expect(zoneDay(Date.parse("2026-12-08T21:42:00Z"))).toBe("2026-12-09");
    expect(zoneDay(Date.parse("2026-12-08T17:59:00Z"))).toBe("2026-12-08");
    expect(zoneDay(Date.parse("2026-12-08T21:42:00Z"), 1)).toBe("2026-12-10");
    expect(zoneDayStart("2026-12-09")).toBe("2026-12-08T18:00:00.000Z");
  });
});
