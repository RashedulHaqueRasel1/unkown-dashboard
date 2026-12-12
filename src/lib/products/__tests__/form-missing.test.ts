import { afterSave, formKey, gatedValues, missingForInput, missingForReview, productErrors, productToInput, toProductChanges, type ProductInput } from "@/lib/products/form";
import { roundMissingInput } from "@/lib/products/round";
import { makeDraftProduct, makeProduct, makeRoundProduct } from "@/test/factories";

const blank = (input: ProductInput): ProductInput => ({
  ...input,
  category: "",
  description: " ",
  plans: [],
  investorSharePercent: "",
  minInvestment: "",
  maxInvestment: "",
  forecastMin: "",
  forecastMax: "",
  target: "",
  startsAt: "",
  endsAt: "",
  risks: [{ id: null, text: "  " }],
});

describe("missingForInput", () => {
  it("reads the same as the saved product's checklist", () => {
    const draft = makeDraftProduct();
    expect(missingForInput(productToInput(draft))).toEqual(missingForReview(draft));
    expect(missingForInput(productToInput(draft))).toEqual({});
  });

  it("lists every empty field, and drops each one as it is filled in", () => {
    const empty = blank(productToInput(makeDraftProduct()));
    expect(Object.keys(missingForInput(empty)).sort()).toEqual(
      [
        "campaign.endsAt",
        "campaign.startsAt",
        "campaign.targetCapCents",
        "category",
        "description",
        "limits.maxInvestmentCents",
        "limits.minInvestmentCents",
        "plans",
        "risks",
      ].sort(),
    );
    const typed = { ...empty, category: "Food", description: "Tea.", target: "2000", risks: [{ id: null, text: "Weather." }] };
    const left = missingForInput(typed);
    expect(left).not.toHaveProperty("category");
    expect(left).not.toHaveProperty("description");
    expect(left).not.toHaveProperty(["campaign.targetCapCents"]);
    expect(left).not.toHaveProperty("risks");
  });

  it("checks the investment limits like A38", () => {
    const input = productToInput(makeDraftProduct());
    expect(missingForInput({ ...input, minInvestment: "0.50" })).toEqual({ "limits.minInvestmentCents": "Set the smallest investment." });
    expect(missingForInput({ ...input, maxInvestment: "0" })).toEqual({ "limits.maxInvestmentCents": "Set the largest investment." });
    expect(missingForInput({ ...input, minInvestment: "100", maxInvestment: "50" })).toEqual({ "limits.maxInvestmentCents": "The largest investment can't be below the smallest." });
    expect(missingForInput({ ...input, minInvestment: "abc" })).toHaveProperty(["limits.minInvestmentCents"]);
  });

  it("asks a round for its own terms, not a share or a forecast", () => {
    const round = productToInput(makeRoundProduct());
    expect(missingForInput(round)).toEqual({});
    const empty = { ...round, investorSharePercent: "", forecastMin: "", forecastMax: "", fixedReturn: "", workEndsAt: "", payoutAt: "" };
    expect(Object.keys(missingForInput(empty)).sort()).toEqual(["round.fixedReturnPercent", "round.payoutAt", "round.workEndsAt"]);
  });
});

describe("roundMissingInput", () => {
  const input = productToInput(makeRoundProduct());

  it("keeps one plan", () => {
    expect(roundMissingInput(input, ["low_risk", "high_risk"])).toEqual({ plans: "Choose one plan: Low risk or High risk." });
    expect(roundMissingInput(input, [])).toHaveProperty("plans");
  });

  it("needs an open slot with a result each for High risk", () => {
    expect(roundMissingInput({ ...input, slotHours: [] }, ["high_risk"])).toEqual({ "round.slotHours": "Open at least one slot." });
    expect(roundMissingInput({ ...input, slotHours: [4, 8], slotRates: { "4": "5", "8": " " } }, ["high_risk"])).toEqual({ "round.slotRates": "Set the result for every open slot." });
    expect(roundMissingInput({ ...input, slotHours: [4], slotRates: { "4": "-20" } }, ["high_risk"])).toEqual({ "round.slotTerms": "Set the range investors see for every open slot." });
    expect(roundMissingInput({ ...input, slotHours: [4], slotRates: { "4": "-20" }, slotMinX: { "4": "0.5" }, slotMaxX: { "4": "1.5" } }, ["high_risk"])).toEqual({});
  });
});

describe("the investors' share", () => {
  it("reads a saved 0 as not set, and a round never sends or checks one (every product is a round)", () => {
    const empty = makeDraftProduct({ investorSharePercent: 0 });
    expect(productToInput(empty).investorSharePercent).toBe("");
    const round = makeRoundProduct({ investorSharePercent: 0 });
    const input = { ...productToInput(round), investorSharePercent: "0" };
    expect(productToInput(round).investorSharePercent).toBe("");
    expect(productErrors(input)).not.toHaveProperty("investorSharePercent");
    expect(toProductChanges(input)).toMatchObject({ investorSharePercent: null });
    expect(gatedValues(round).investorSharePercent).toBeNull();
    expect(productErrors({ ...productToInput(empty), investorSharePercent: "0" })).not.toHaveProperty("investorSharePercent");
  });
});

describe("afterSave", () => {
  it("takes the saved product on a draft, so a new risk keeps its id", () => {
    const typed = { ...productToInput(makeDraftProduct()), risks: [{ id: null, text: "12" }] };
    const saved = makeDraftProduct({ risks: [{ id: "rsk_new", text: "12" }] });
    expect(afterSave(typed, saved, false).risks).toEqual([{ id: "rsk_new", text: "12" }]);
  });

  it("keeps term changes not confirmed yet on a live product", () => {
    const typed = { ...productToInput(makeProduct()), maxInvestment: "9000", risks: [{ id: null, text: "New." }] };
    const saved = makeProduct({ risks: [{ id: "rsk_new", text: "New." }] });
    const next = afterSave(typed, saved, true);
    expect(next.maxInvestment).toBe("9000");
    expect(next.risks).toEqual([{ id: "rsk_new", text: "New." }]);
  });

  it("keys the form on approval", () => {
    expect(formKey(makeDraftProduct({ approvedAt: null }))).not.toBe(formKey(makeDraftProduct({ approvedAt: "2026-12-08T21:32:46Z" })));
  });
});
