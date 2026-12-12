import { connection } from "next/server";
import { requestTime } from "@/lib/utils/clock";
import {
  bandLabel,
  groupsOfFour,
  countryName,
  daysSince,
  formatBytes,
  formatCents,
  formatDate,
  formatNumber,
  formatTime,
  humanize,
  initials,
  parseDollarsToCents,
  waitingFor,
} from "@/lib/utils/format";

jest.mock("next/server", () => ({ connection: jest.fn(async () => undefined) }));

describe("format", () => {
  it("shows money as dollars with two decimals", () => {
    expect(formatCents(101990)).toBe("$1,019.90");
    expect(formatCents(0)).toBe("$0.00");
    expect(formatNumber(3214.6)).toBe("3,215");
  });

  it("turns codes into words", () => {
    expect(humanize("food_and_drink")).toBe("Food and drink");
    expect(humanize(null)).toBe("—");
    expect(countryName("bd")).toBe("Bangladesh");
    expect(countryName("XX")).toBe("XX");
    expect(bandLabel("1m_5m")).toBe("$1M to $5M");
    expect(bandLabel("over_5m")).toBe("Over $5M");
    expect(bandLabel("new_band")).toBe("New band");
  });

  it("shows times and dates in Bangladesh time", () => {
    expect(formatTime("2026-12-01T15:17:04Z")).toBe("1 Dec 2026, 9:17 pm");
    expect(formatTime("2026-12-01T20:05:00Z")).toBe("2 Dec 2026, 2:05 am");
    expect(formatDate("2026-11-01T09:00:00Z")).toBe("1 Nov 2026");
    expect(formatDate("2026-11-01T19:00:00Z")).toBe("2 Nov 2026");
  });

  it("says how long something has waited", () => {
    const now = Date.parse("2026-12-01T12:00:00Z");
    expect(waitingFor("2026-12-01T11:48:00Z", now)).toBe("12 min");
    expect(waitingFor("2026-12-01T07:00:00Z", now)).toBe("5h");
    expect(waitingFor("2026-11-30T12:00:00Z", now)).toBe("1 day");
    expect(waitingFor("2026-11-28T10:00:00Z", now)).toBe("3 days");
    expect(waitingFor("2026-12-02T00:00:00Z", now)).toBe("0 min");
    expect(daysSince("2026-11-28T10:00:00Z", now)).toBe(3);
  });

  it("reads dollars typed by a person", () => {
    expect(parseDollarsToCents("4,200,000")).toBe(420000000);
    expect(parseDollarsToCents("$12.5")).toBe(1250);
    expect(parseDollarsToCents("12.345")).toBeNull();
    expect(parseDollarsToCents("lots")).toBeNull();
    expect(parseDollarsToCents("9".repeat(20))).toBeNull();
  });

  it("shows file sizes", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(120334)).toBe("118 KB");
    expect(formatBytes(1024 * 1024)).toBe("1.0 MB");
  });
});

describe("requestTime", () => {
  it("waits for the request, then reads the clock", async () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(42);
    await expect(requestTime()).resolves.toBe(42);
    expect(connection).toHaveBeenCalled();
    now.mockRestore();
  });
});

describe("groupsOfFour", () => {
  it("splits a setup key into groups of four, the last one shorter", () => {
    expect(groupsOfFour("JBSWY3DPEHPK3PXP")).toEqual(["JBSW", "Y3DP", "EHPK", "3PXP"]);
    expect(groupsOfFour("ABCDEF")).toEqual(["ABCD", "EF"]);
  });

  it("ignores spaces already in the key, and answers nothing for an empty one", () => {
    expect(groupsOfFour("ABCD EFGH")).toEqual(["ABCD", "EFGH"]);
    expect(groupsOfFour("")).toEqual([]);
  });
});
describe("initials", () => {
  it("takes the first and last name's first letters", () => {
    expect(initials("Arif Rahman")).toBe("AR");
    expect(initials("  ayesha  binte  karim ")).toBe("AK");
    expect(initials("rahim")).toBe("R");
    expect(initials("   ")).toBe("?");
  });
});
