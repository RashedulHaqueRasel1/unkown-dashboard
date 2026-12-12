import { gatedValues, missingForReview, productErrors, productToInput, termsChanges, toLiveChanges, toProductChanges } from "@/lib/products/form";
import {
  acceptsSlotRate,
  emptyRound,
  exampleLine,
  formatPercent,
  roundChanges,
  roundErrors,
  roundMissing,
  roundMoneyErrors,
  roundPhases,
  roundPreview,
  roundToInput,
  slotRateHint,
  toRoundMoney,
  withPercent,
} from "@/lib/products/round";
import { makeDraftProduct, makeProduct, makeRoundProduct, makeRoundTerms } from "@/test/factories";

const NOW = Date.parse("2026-12-09T10:00:00Z");

const highRound = () =>
  makeRoundProduct({
    plans: ["high_risk"],
    round: makeRoundTerms({
      plan: "high_risk",
      fixedReturnPercent: null,
      workEndsAt: null,
      payoutAt: null,
      slotHours: [4, 8],
      slotRates: [
        { slotHours: 4, percent: 5 },
        { slotHours: 8, percent: -20 },
      ],
      money: null,
    }),
  });

describe("slot result limits", () => {
  it("takes part-typed numbers from -100 to 1000 and nothing past them", () => {
    for (const ok of ["", "-", "5", "-20", "-100", "1000", "12.", "12.5", "-99.99"]) expect(acceptsSlotRate(ok)).toBe(true);
    for (const no of ["-101", "-25454", "1000.01", "1001", "abc", "1.234", ".", "--5"]) expect(acceptsSlotRate(no)).toBe(false);
  });

  it("says what a result is in x, and that -100 loses only what was put in", () => {
    expect(slotRateHint("-20")).toBe("= 0.8x");
    expect(slotRateHint("300")).toBe("= 4x");
    expect(slotRateHint("-100")).toBe("= 0x: loses all they put in, never more");
    expect(slotRateHint("")).toBeNull();
    expect(slotRateHint("-")).toBeNull();
  });
});

describe("round form", () => {
  it("fills from a saved round, and an empty round when none is saved", () => {
    expect(roundToInput(makeRoundProduct())).toMatchObject({ fundingModel: "round", ownContribution: "20000", fixedReturn: "6.5", workEndsAt: "2026-12-31T05:59", payoutAt: "2026-12-31T15:00" });
    expect(roundToInput(highRound())).toMatchObject({ slotHours: [4, 8], slotRates: { "4": "5", "8": "-20" } });
    expect(roundToInput(makeProduct({ round: null }))).toEqual(emptyRound());
  });

  it("checks a round's fields", () => {
    const input = { ...roundToInput(makeRoundProduct()) };
    expect(roundErrors(input, ["low_risk"], "2026-12-15T23:59")).toEqual({});
    const bad = roundErrors({ ...input, ownContribution: "lots", fixedReturn: "0", workEndsAt: "2026-12-10T00:00", payoutAt: "2026-12-01T00:00" }, ["low_risk", "high_risk"], "2026-12-15T23:59");
    expect(Object.keys(bad).sort()).toEqual(["plans", "round.fixedReturnPercent", "round.ownContributionCents", "round.payoutAt", "round.workEndsAt"].sort());
    expect(roundErrors({ ...input, fixedReturn: "abc", workEndsAt: "soon", payoutAt: "later" }, ["low_risk"], "")).toMatchObject({
      "round.fixedReturnPercent": expect.any(String),
      "round.workEndsAt": "Choose a date and time.",
      "round.payoutAt": "Choose a date and time.",
    });
    expect(roundErrors({ ...input, slotHours: [4], slotRates: { "4": "-150" } }, ["high_risk"], "")).toHaveProperty(["round.slotRates"]);
  });

  it("sends only the chosen plan's fields", () => {
    expect(roundChanges(roundToInput(makeRoundProduct()), ["low_risk"])).toEqual({
      ownContributionCents: 2000000,
      fixedReturnPercent: 6.5,
      returnMinPercent: 5,
      returnMaxPercent: 8,
      slotHours: [],
      slotRates: [],
      slotTerms: [],
      workEndsAt: "2026-12-30T23:59:00.000Z",
      payoutAt: "2026-12-31T09:00:00.000Z",
    });
    const high = roundToInput(highRound());
    expect(roundChanges({ ...high, slotRates: { ...high.slotRates, "8": "" } }, ["high_risk"])).toMatchObject({
      fixedReturnPercent: null,
      slotHours: [4, 8],
      slotRates: [{ slotHours: 4, percent: 5 }],
      payoutAt: null,
    });
  });

  it("lists what a round still needs for review", () => {
    expect(roundMissing(makeRoundProduct())).toEqual({});
    expect(roundMissing({ plans: ["low_risk", "high_risk"], round: null })).toHaveProperty("plans");
    expect(Object.keys(roundMissing({ plans: ["low_risk"], round: null })).sort()).toEqual(["round.fixedReturnPercent", "round.payoutAt", "round.returnMinPercent", "round.workEndsAt"]);
    expect(roundMissing({ plans: ["high_risk"], round: makeRoundTerms({ slotHours: [] }) })).toHaveProperty(["round.slotHours"]);
    expect(roundMissing({ plans: ["high_risk"], round: makeRoundTerms({ slotHours: [4, 8], slotRates: [{ slotHours: 4, percent: 1 }] }) })).toHaveProperty(["round.slotRates"]);
  });

  it("works out the preview: $20k own + $30k raised, $31,950 back, $1,000 → $1,065", () => {
    const p = roundPreview(roundToInput(makeRoundProduct()), ["low_risk"], "30,000");
    expect(p).toMatchObject({ ownCents: 2000000, targetCents: 3000000, totalCents: 5000000, repayCents: 3195000, exampleCents: 106500, slots: [] });
    expect(exampleLine(106500)).toBe("$1,000.00 → $1,065.00");
    const h = roundPreview(roundToInput(highRound()), ["high_risk"], "");
    expect(h).toMatchObject({ targetCents: null, totalCents: null, repayCents: null, exampleCents: null });
    expect(h.slots).toEqual([
      { slotHours: 4, percent: 5, exampleCents: 105000, minX: null, maxX: null },
      { slotHours: 8, percent: -20, exampleCents: 80000, minX: null, maxX: null },
    ]);
    expect(withPercent(999, -6.5)).toBe(935);
    expect(formatPercent(5)).toBe("+5%");
    expect(formatPercent(-20)).toBe("-20%");
  });
});

describe("product form with rounds", () => {
  it("drops the forecast and share from review, adds the round's needs", () => {
    const draft = makeDraftProduct({ fundingModel: "round", plans: ["low_risk"], investorSharePercent: null, forecast: { minPercent: null, maxPercent: null }, round: null });
    const m = missingForReview(draft);
    expect(m).not.toHaveProperty(["forecast.minPercent"]);
    expect(m).not.toHaveProperty("investorSharePercent");
    expect(m).toHaveProperty(["round.payoutAt"]);
  });

  it("checks round fields with the rest and sends `round`", () => {
    const input = productToInput(makeRoundProduct());
    expect(productErrors({ ...input, plans: ["low_risk", "high_risk"] })).toHaveProperty("plans");
    expect(toProductChanges(input)).toMatchObject({ fundingModel: "round", round: { fixedReturnPercent: 6.5 } });
    expect(toProductChanges(productToInput(makeProduct()))).toHaveProperty("round");
  });

  it("lets a live High risk round change slot results at once; the other terms are gated", () => {
    const high = highRound();
    const input = productToInput(high);
    expect(toLiveChanges({ ...input, slotRates: { "4": "7", "8": "-20" } })).toMatchObject({ round: { slotRates: [{ slotHours: 4, percent: 7 }, { slotHours: 8, percent: -20 }] } });
    expect(toLiveChanges(productToInput(makeRoundProduct()))).not.toHaveProperty("round");
    expect(termsChanges(input, high)).toEqual({});
    expect(termsChanges({ ...input, slotHours: [4, 8, 12] }, high)).toEqual({ "round.slotHours": [4, 8, 12] });
    const low = makeRoundProduct();
    expect(termsChanges({ ...productToInput(low), fixedReturn: "7" }, low)).toEqual({ "round.fixedReturnPercent": 7 });
    expect(gatedValues(makeProduct())["round.slotHours"]).toEqual([]);
    expect(termsChanges(productToInput(makeProduct()), makeProduct())).toEqual({});
  });
});

describe("round phases", () => {
  it("walks a Low risk round from raising to payout", () => {
    const p = makeRoundProduct();
    expect(roundPhases(p, NOW).map((x) => [x.key, x.state])).toEqual([
      ["raise", "now"],
      ["send", "next"],
      ["work", "next"],
      ["repay", "next"],
      ["payout", "next"],
    ]);
    const after = Date.parse("2026-12-20T00:00:00Z");
    expect(roundPhases(p, after).map((x) => x.state)).toEqual(["done", "now", "now", "next", "next"]);
    const sent = makeRoundProduct({ round: makeRoundTerms({ money: { ...makeRoundTerms().money!, releasedCents: 3000000, releasedAt: "2026-12-16T00:00:00Z", shortCents: 0 } }) });
    expect(roundPhases(sent, Date.parse("2027-01-01T00:00:00Z")).map((x) => x.state)).toEqual(["done", "done", "done", "done", "done"]);
  });

  it("shows a High risk round's slots", () => {
    const phases = roundPhases(highRound(), NOW);
    expect(phases.map((x) => x.key)).toEqual(["raise", "payout"]);
    expect(phases[1].state).toBe("now");
    expect(roundPhases(highRound(), Date.parse("2026-11-01T00:00:00Z"))[1].state).toBe("next");
  });
});

describe("round money form", () => {
  it("checks and builds A125 and A126", () => {
    const input = { amount: "30,000", reference: "0xabc", receivedOn: "2026-12-09", reason: "Funding closed." };
    expect(roundMoneyErrors("release", input, NOW)).toEqual({});
    // Cash: the reference is optional, the amount is not.
    expect(roundMoneyErrors("release", { ...input, amount: "0", reference: " " }, NOW)).toEqual({ amount: expect.any(String) });
    expect(roundMoneyErrors("release", { ...input, reference: "x".repeat(201) }, NOW)).toHaveProperty("reference");
    expect(roundMoneyErrors("repayment", { ...input, receivedOn: "2026-12-31" }, NOW)).toEqual({ receivedOn: "This date is in the future." });
    expect(roundMoneyErrors("repayment", { ...input, receivedOn: "soon" }, NOW)).toEqual({ receivedOn: "Choose a date." });
    expect(toRoundMoney("release", input)).toEqual({ amountCents: 3000000, reference: "0xabc", reason: "Funding closed." });
    expect(toRoundMoney("repayment", { ...input, reason: "" })).toEqual({ amountCents: 3000000, reference: "0xabc", receivedAt: "2026-12-09T00:00:00Z" });
  });
});
