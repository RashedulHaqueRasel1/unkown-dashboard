import { approvalNeedsStepUp, campaignActions, changeTermsLabel, closeLabel, isOverdue, raisedPercent, relativeTo, resumeLabel } from "@/lib/products/campaign";
import {
  commentsByField,
  fromZoneInput,
  gatedValues,
  isEditableDraft,
  missingForReview,
  reviewProblems,
  productErrors,
  productToInput,
  termsChanges,
  toLiveChanges,
  toProductChanges,
  toZoneInput,
  type ProductInput,
} from "@/lib/products/form";
import { campaignStatus, fieldLabel, formatFieldValue, planLabel, productStatus, requestStatus, reviewStatus } from "@/lib/products/labels";
import { anyOn, emergencyChanged, turnsOn } from "@/lib/settings/emergency";
import { makeAdmin, makeCampaign, makeCompanyUser, makeDraftProduct, makeEmergency, makeProduct } from "@/test/factories";

const NOW = Date.parse("2026-12-02T12:00:00Z");

describe("product form", () => {
  it("fills from a live product's campaign, and from a draft's proposal", () => {
    expect(productToInput(makeProduct())).toMatchObject({
      name: "Premium tea blend",
      investorSharePercent: "",
      minInvestment: "50",
      maxInvestment: "5000",
      forecastMin: "4",
      price: "5",
      target: "50000",
      startsAt: "2026-11-20T15:00",
      endsAt: "2026-12-05T19:00",
      risks: [{ id: "rsk_1", text: "Tea prices rose 12% last year." }],
    });
    const draft = productToInput(
      makeDraftProduct({ category: null, description: null, investorSharePercent: null, limits: { minInvestmentCents: null, maxInvestmentCents: null }, metrics: { priceCents: null, marginPercent: null, stockInMarket: null } }),
    );
    expect(draft).toMatchObject({ category: "", description: "", investorSharePercent: "", minInvestment: "", price: "", target: "50000", startsAt: "2026-12-10T15:00" });
  });

  it("reads and writes date inputs in Bangladesh time", () => {
    expect(toZoneInput(null)).toBe("");
    expect(fromZoneInput("2026-12-05T19:00")).toBe("2026-12-05T13:00:00.000Z");
    expect(fromZoneInput("5 Dec")).toBeNull();
    expect(fromZoneInput("2026-13-45T99:00")).toBeNull();
  });

  it("accepts a draft with only a name", () => {
    const input: ProductInput = { ...productToInput(makeDraftProduct()), investorSharePercent: "", minInvestment: "", maxInvestment: "", forecastMin: "", forecastMax: "", target: "", startsAt: "", endsAt: "", risks: [] };
    expect(productErrors(input)).toEqual({});
  });

  it("explains each problem next to its field path", () => {
    const base = productToInput(makeProduct());
    expect(
      productErrors({
        ...base,
        name: " ",
        description: "x".repeat(2001),
        investorSharePercent: "120",
        minInvestment: "abc",
        maxInvestment: "1,0,0.555",
        forecastMin: "x",
        forecastMax: "y",
        price: "free",
        marginPercent: "150",
        stockInMarket: "1.5",
        target: "lots",
        startsAt: "soon",
        endsAt: "later",
        risks: [{ id: null, text: " " }],
      }),
    ).toEqual({
      name: "Enter the product's name.",
      description: expect.stringMatching(/2,000/),
      "limits.minInvestmentCents": expect.any(String),
      "limits.maxInvestmentCents": expect.any(String),
      "forecast.minPercent": expect.any(String),
      "forecast.maxPercent": expect.any(String),
      "metrics.priceCents": expect.any(String),
      "metrics.marginPercent": expect.any(String),
      "metrics.stockInMarket": expect.any(String),
      "campaign.targetCapCents": expect.any(String),
      "campaign.startsAt": "Choose a date and time.",
      "campaign.endsAt": "Choose a date and time.",
      risks: expect.stringMatching(/empty/),
    });
  });

  it("checks the plan's own rules: order of limits, forecast and dates", () => {
    const base = productToInput(makeProduct());
    expect(productErrors({ ...base, name: "x".repeat(121), minInvestment: "0.50", maxInvestment: "", forecastMin: "9", forecastMax: "4", target: "0", startsAt: "2026-12-05T13:00", endsAt: "2026-12-05T13:00" })).toEqual({
      name: expect.stringMatching(/120/),
      "limits.minInvestmentCents": "The smallest investment is at least $1.00.",
      "forecast.minPercent": "The low forecast can't be more than the high one.",
      "campaign.targetCapCents": "Enter a target above $0.",
      "campaign.endsAt": "The end must be after the start.",
    });
    expect(productErrors({ ...base, minInvestment: "600", maxInvestment: "500" })).toEqual({ "limits.minInvestmentCents": "The smallest investment can't be more than the largest." });
    expect(productErrors({ ...base, risks: [{ id: null, text: "x".repeat(501) }] })).toEqual({ risks: expect.stringMatching(/500/) });
  });

  it("sends every field for a draft, and only the live fields once approved", () => {
    const input = { ...productToInput(makeProduct()), category: "", risks: [{ id: "rsk_1", text: "Tea prices rose." }, { id: null, text: " New risk " }] };
    expect(toProductChanges(input)).toEqual({
      name: "Premium tea blend",
      category: null,
      description: "A black tea blend grown in Sylhet and sold in 340 shops.",
      imageFileIds: ["fil_4"],
      plans: ["low_risk"],
      investorSharePercent: null,
      limits: { minInvestmentCents: 5000, maxInvestmentCents: 500000 },
      forecast: { minPercent: 4, maxPercent: 7 },
      metrics: { priceCents: 500, marginPercent: 18, stockInMarket: 3150 },
      campaign: { targetCapCents: 5000000, startsAt: "2026-11-20T09:00:00.000Z", endsAt: "2026-12-05T13:00:00.000Z" },
      risks: [{ id: "rsk_1", text: "Tea prices rose." }, { text: "New risk" }],
      documents: [{ fileId: "fil_9", title: "2025 accounts" }],
      fundingModel: "round",
      round: {
        ownContributionCents: 2000000,
        fixedReturnPercent: 6.5,
        returnMinPercent: 5,
        returnMaxPercent: 8,
        slotHours: [],
        slotRates: [],
        slotTerms: [],
        workEndsAt: "2026-12-30T23:59:00.000Z",
        payoutAt: "2026-12-31T09:00:00.000Z",
      },
    });
    expect(Object.keys(toLiveChanges(input)).sort()).toEqual(["description", "documents", "imageFileIds", "metrics", "risks"]);
  });

  it("finds the terms a live form changes, by path", () => {
    const p = makeProduct();
    expect(termsChanges(productToInput(p), p)).toEqual({});
    expect(termsChanges({ ...productToInput(p), maxInvestment: "8000", endsAt: "2026-12-20T19:00" }, p)).toEqual({
      "limits.maxInvestmentCents": 800000,
      "campaign.endsAt": "2026-12-20T13:00:00.000Z",
    });
    expect(gatedValues(makeDraftProduct())["campaign.targetCapCents"]).toBe(5000000);
    // Seconds the API keeps don't count: the inputs hold minutes.
    const withSeconds = makeProduct({ campaign: makeCampaign({ startsAt: "2026-11-20T09:00:41.512Z", endsAt: "2026-12-05T13:00:07Z" }) });
    expect(termsChanges(productToInput(withSeconds), withSeconds)).toEqual({});
  });

  it("lists what still stops a product going for review", () => {
    expect(missingForReview(makeDraftProduct())).toEqual({});
    expect(
      missingForReview(
        makeDraftProduct({
          description: " ",
          plans: [],
          investorSharePercent: null,
          limits: { minInvestmentCents: null, maxInvestmentCents: null },
          forecast: { minPercent: null, maxPercent: null },
          proposedCampaign: { targetCapCents: null, startsAt: null, endsAt: null },
          risks: [],
        }),
      ),
    ).toEqual({
      description: expect.any(String),
      plans: expect.any(String),
      "limits.minInvestmentCents": expect.any(String),
      "limits.maxInvestmentCents": expect.any(String),
      "campaign.targetCapCents": expect.any(String),
      "campaign.startsAt": expect.any(String),
      "campaign.endsAt": expect.any(String),
      risks: "Add at least one risk.",
    });
  });

  it("counts the API's empty draft values (\"\", 0) as missing, like A38 does", () => {
    const empty = makeDraftProduct({ category: "", investorSharePercent: 0, limits: { minInvestmentCents: 0, maxInvestmentCents: 0 } });
    expect(missingForReview(empty)).toMatchObject({
      category: "Choose a category.",
      "limits.minInvestmentCents": expect.any(String),
      "limits.maxInvestmentCents": "Set the largest investment.",
    });
    expect(missingForReview(makeDraftProduct({ limits: { minInvestmentCents: 50, maxInvestmentCents: 10_000 } }))).toEqual({ "limits.minInvestmentCents": expect.any(String) });
    expect(missingForReview(makeDraftProduct({ limits: { minInvestmentCents: 10_000, maxInvestmentCents: 5_000 } }))).toEqual({
      "limits.maxInvestmentCents": "The largest investment can't be below the smallest.",
    });
  });

  it("lists the product's own problems from an approve answer, leaving the dialog's fields out", () => {
    expect(reviewProblems({ plans: "Choose at least one plan.", startsAt: "Choose a date.", reason: "Too long.", "campaign.targetCapCents": "Enter the target." }, fieldLabel)).toEqual([
      { field: "plans", label: fieldLabel("plans"), message: "Choose at least one plan." },
      { field: "campaign.targetCapCents", label: fieldLabel("campaign.targetCapCents"), message: "Enter the target." },
    ]);
    expect(reviewProblems({}, fieldLabel)).toEqual([]);
  });

  it("groups review comments by field, the whole product under an empty key", () => {
    expect(
      commentsByField([
        { field: "risks", message: "Add the price risk." },
        { field: "risks", message: "And weather." },
        { field: null, message: "Nearly there." },
      ]),
    ).toEqual({ risks: "Add the price risk. And weather.", "": "Nearly there." });
    expect(isEditableDraft({ reviewStatus: "changes_requested" })).toBe(true);
    expect(isEditableDraft({ reviewStatus: "in_review" })).toBe(false);
  });
});

describe("campaign actions", () => {
  const owner = makeCompanyUser();
  const member = makeCompanyUser({ companyRole: "member", permissions: ["product.create", "product.edit_draft"] });
  const admin = makeAdmin();

  it("lets an owner pause a live campaign at once, and ask for the rest", () => {
    const a = campaignActions(makeProduct(), owner, { now: NOW });
    expect(a).toMatchObject({ direct: false, pause: true, resume: false, close: true, changeTerms: true, removeRisk: true, blockedReason: null });
    expect(resumeLabel(a.direct)).toBe("Ask to resume");
    expect(closeLabel(a.direct)).toBe("Ask to close");
    expect(changeTermsLabel(a.direct)).toBe("Ask to change terms");
  });

  it("gives an admin every action, applied at once", () => {
    const a = campaignActions(makeProduct({ campaign: makeCampaign({ status: "paused", endsAt: "2026-12-10T00:00:00Z" }) }), admin, { now: NOW });
    expect(a).toMatchObject({ direct: true, pause: false, resume: true, close: true });
    expect(resumeLabel(true)).toBe("Resume campaign");
    expect(closeLabel(true)).toBe("Close campaign");
    expect(changeTermsLabel(true)).toBe("Change terms");
  });

  it("gives a member nothing", () => {
    expect(campaignActions(makeProduct(), member, { now: NOW })).toMatchObject({ pause: false, resume: false, close: false, changeTerms: false });
  });

  it("can't resume after the closing date, and knows what already waits", () => {
    const p = makeProduct({ campaign: makeCampaign({ status: "paused", endsAt: "2026-12-01T00:00:00Z" }), openRequests: [{ id: "req_5", type: "close", status: "pending" }] });
    const a = campaignActions(p, owner, { now: NOW });
    expect(a.resume).toBe(false);
    expect(a.pending).toEqual({ close: "req_5" });
  });

  it("does nothing before approval, after the end, or for a suspended company", () => {
    expect(campaignActions(makeDraftProduct(), owner)).toMatchObject({ pause: false, close: false, blockedReason: null });
    expect(campaignActions(makeProduct({ campaign: makeCampaign({ status: "closed" }) }), owner, { now: NOW })).toMatchObject({ close: false, changeTerms: false, blockedReason: expect.stringMatching(/ended/) });
    expect(campaignActions(makeProduct(), owner, { companySuspended: true })).toMatchObject({ pause: false, blockedReason: expect.stringMatching(/suspended/) });
    // An admin can still act on a suspended company's campaign.
    expect(campaignActions(makeProduct(), admin, { companySuspended: true, now: NOW })).toMatchObject({ pause: true });
  });

  it("measures progress, distance and age", () => {
    expect(raisedPercent({ poolCents: 3200000, targetCapCents: 5000000 })).toBe(64);
    expect(raisedPercent({ poolCents: 9, targetCapCents: 0 })).toBe(0);
    expect(raisedPercent({ poolCents: 7, targetCapCents: 5 })).toBe(100);
    expect(relativeTo("2026-12-02T12:00:20Z", NOW)).toBe("just now");
    expect(relativeTo("2026-12-02T12:30:00Z", NOW)).toBe("in 30 min");
    expect(relativeTo("2026-12-02T17:00:00Z", NOW)).toBe("in 5h");
    expect(relativeTo("2026-12-03T12:00:00Z", NOW)).toBe("in 1 day");
    expect(relativeTo("2026-11-29T12:00:00Z", NOW)).toBe("3 days ago");
    expect(isOverdue("2026-12-01T11:00:00Z", NOW)).toBe(true);
    expect(isOverdue("2026-12-02T11:00:00Z", NOW)).toBe(false);
    expect(approvalNeedsStepUp("close")).toBe(true);
    expect(approvalNeedsStepUp("resume")).toBe(false);
  });
});

describe("product labels", () => {
  it("names statuses, plans and fields", () => {
    expect(reviewStatus("in_review").label).toBe("In review");
    expect(campaignStatus("paused")).toMatchObject({ label: "Paused", tone: "caution" });
    expect(requestStatus("pending").label).toBe("Waiting for admin");
    expect(productStatus(makeDraftProduct()).label).toBe("Draft");
    expect(productStatus(makeProduct()).label).toBe("Live");
    expect(planLabel("low_risk")).toBe("Low risk");
    expect(planLabel("other" as never)).toBe("Other");
    expect(fieldLabel(null)).toBe("Whole product");
    expect(fieldLabel("limits.maxInvestmentCents")).toBe("Largest investment");
    expect(fieldLabel("metrics.unknown_thing")).toBe("Unknown thing");
  });

  it("formats changed values for people", () => {
    expect(formatFieldValue("limits.maxInvestmentCents", 800000)).toBe("$8,000.00");
    expect(formatFieldValue("investorSharePercent", 40)).toBe("40%");
    expect(formatFieldValue("metrics.stockInMarket", 3150)).toBe("3,150");
    expect(formatFieldValue("campaign.endsAt", "2026-12-20T13:00:00Z")).toBe("20 Dec 2026, 7:00 pm");
    expect(formatFieldValue("campaign.endsAt", "not a date")).toBe("not a date");
    expect(formatFieldValue("plans", ["high_risk", "low_risk"])).toBe("High risk, Low risk");
    expect(formatFieldValue("plans", [{ a: 1 }])).toBe('{"a":1}');
    expect(formatFieldValue("name", "Tea")).toBe("Tea");
    expect(formatFieldValue("name", null)).toBe("—");
    expect(formatFieldValue("x", { a: 1 })).toBe('{"a":1}');
  });
});

describe("emergency switches", () => {
  it("knows when a change turns a switch on, changes anything, or leaves one on", () => {
    const current = makeEmergency();
    const off = { pauseInvestments: false, pauseDeposits: false, pauseWithdrawals: false, platformNotice: "" };
    expect(turnsOn({ ...off, pauseDeposits: true }, current)).toBe(true);
    expect(turnsOn(off, makeEmergency({ pauseDeposits: true }))).toBe(false);
    expect(emergencyChanged(off, current)).toBe(false);
    expect(emergencyChanged({ ...off, platformNotice: " Back soon " }, current)).toBe(true);
    expect(anyOn(makeEmergency({ pauseWithdrawals: true }))).toBe(true);
    expect(anyOn(current)).toBe(false);
  });
});
