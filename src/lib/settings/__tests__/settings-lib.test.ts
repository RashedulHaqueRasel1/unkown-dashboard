import { feeErrors, feeInput, formatPercent, parseRate, startsAt, toFeeChange } from "@/lib/settings/fees";
import { RULES, formatRule, ruleChanges, ruleErrors, ruleInput, toRules } from "@/lib/settings/rules";
import { makeFees, makeRules } from "@/test/factories";

const NOW = Date.parse("2026-12-03T10:00:00Z");
const current = makeFees().current;

describe("fees", () => {
  it("fills the form with today's rates, starting tomorrow", () => {
    expect(feeInput(current, NOW)).toEqual({ transactionFeePercent: "2.5", withdrawalFeePercent: "2.5", starts: "later", startDate: "2026-12-04", reason: "" });
  });

  it("reads a rate from 0 to 50 with up to two decimals", () => {
    expect(parseRate("3")).toBe(3);
    expect(parseRate(" 2.75 % ")).toBe(2.75);
    expect(parseRate("0")).toBe(0);
    expect(parseRate("50")).toBe(50);
    expect(parseRate("50.01")).toBeNull();
    expect(parseRate("2.555")).toBeNull();
    expect(parseRate("-1")).toBeNull();
    expect(parseRate("")).toBeNull();
    expect(formatPercent(2.5)).toBe("2.5%");
  });

  it("starts now, or at 00:00 Bangladesh time on a later day", () => {
    expect(startsAt({ starts: "now", startDate: "" }, NOW)).toBe("2026-12-03T10:00:00.000Z");
    expect(startsAt({ starts: "later", startDate: "2027-01-01" }, NOW)).toBe("2026-12-31T18:00:00.000Z");
  });

  it("checks the rates and the day", () => {
    const input = feeInput(current, NOW);
    expect(feeErrors({ ...input, transactionFeePercent: "3" }, current, NOW)).toEqual({});
    expect(feeErrors({ ...input, transactionFeePercent: "x", withdrawalFeePercent: "60" }, current, NOW)).toEqual({ transactionFeePercent: expect.any(String), withdrawalFeePercent: expect.any(String) });
    expect(feeErrors({ ...input, startDate: "2026-12-03" }, current, NOW).startDate).toMatch(/after today/);
    expect(feeErrors({ ...input, startDate: "soon" }, current, NOW).startDate).toMatch(/Choose the day/);
    expect(feeErrors({ ...input, starts: "now" }, current, NOW).transactionFeePercent).toMatch(/rates now/);
    expect(feeErrors({ ...input, starts: "now", withdrawalFeePercent: "2" }, current, NOW)).toEqual({});
  });

  it("builds A108's body", () => {
    expect(toFeeChange({ ...feeInput(current, NOW), transactionFeePercent: "3%", reason: " New pricing. " }, NOW)).toEqual({
      transactionFeePercent: 3,
      withdrawalFeePercent: 2.5,
      effectiveFrom: "2026-12-03T18:00:00.000Z",
      reason: "New pricing.",
    });
    expect(toFeeChange({ ...feeInput(current, NOW), transactionFeePercent: "x" }, NOW).transactionFeePercent).toBe(0);
  });
});

describe("rules", () => {
  const rules = makeRules();

  it("fills the form, money in dollars", () => {
    expect(ruleInput(rules)).toEqual({ cancelWindowMinutes: "15", addressCoolingOffHours: "24", newAddressEveryHours: "4", dataLateAfterMinutes: "60", unusualValueFactor: "3", companyPaymentDueDays: "7", reserveAlertBelowCents: "10,000.00", reason: "" });
  });

  it("writes each rule with its unit", () => {
    expect(formatRule("cancelWindowMinutes", 15)).toBe("15 minutes");
    expect(formatRule("companyPaymentDueDays", 1)).toBe("1 day");
    expect(formatRule("unusualValueFactor", 3)).toBe("3 times");
    expect(formatRule("reserveAlertBelowCents", 1000000)).toBe("$10,000.00");
  });

  it("checks every field", () => {
    expect(ruleErrors(ruleInput(rules))).toEqual({});
    const bad = { ...ruleInput(rules), cancelWindowMinutes: "1.5", addressCoolingOffHours: "999", unusualValueFactor: "1", reserveAlertBelowCents: "lots", companyPaymentDueDays: "" };
    const errors = ruleErrors(bad);
    expect(Object.keys(errors).sort()).toEqual(["addressCoolingOffHours", "cancelWindowMinutes", "companyPaymentDueDays", "reserveAlertBelowCents", "unusualValueFactor"]);
    expect(errors.reserveAlertBelowCents).toMatch(/dollars/);
    expect(errors.unusualValueFactor).toMatch(/like 3/);
    expect(errors.cancelWindowMinutes).toMatch(/whole number of minutes/);
    expect(ruleErrors({ reason: "" } as never)).toHaveProperty("cancelWindowMinutes");
  });

  it("turns the form into A109's body and lists what changes", () => {
    const input = { ...ruleInput(rules), cancelWindowMinutes: "30", unusualValueFactor: "2.5", reserveAlertBelowCents: "20,000" };
    expect(toRules(input)).toEqual({ ...rules, cancelWindowMinutes: 30, unusualValueFactor: 2.5, reserveAlertBelowCents: 2000000 });
    expect(toRules({ reason: "" } as never).cancelWindowMinutes).toBe(0);
    expect(ruleChanges(input, rules)).toEqual([
      { key: "cancelWindowMinutes", label: RULES[0].label, before: "15 minutes", after: "30 minutes" },
      { key: "unusualValueFactor", label: RULES[4].label, before: "3 times", after: "2.5 times" },
      { key: "reserveAlertBelowCents", label: RULES[6].label, before: "$10,000.00", after: "$20,000.00" },
    ]);
    expect(ruleChanges({ ...input, cancelWindowMinutes: "x" }, rules).map((c) => c.key)).not.toContain("cancelWindowMinutes");
  });
});
