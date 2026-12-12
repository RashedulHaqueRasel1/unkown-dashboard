import { autoChecks, eyeChecks, initials, missingPhotos, queuePosition, queueStats } from "@/lib/investors/kyc-review";
import { makeKycReview } from "@/test/factories";

const image = { url: "https://files.example.com/x", expiresAt: "2026-12-01T15:22:00Z" };
const state = (key: string, r = makeKycReview()) => autoChecks(r).find((c) => c.key === key);

describe("initials", () => {
  it("takes the first and last name's letters, or two letters of one name", () => {
    expect(initials("Amina Rahman")).toBe("AR");
    expect(initials("  md  abdul  karim ")).toBe("MK");
    expect(initials("Cher")).toBe("CH");
    expect(initials("   ")).toBe("?");
  });
});

describe("missingPhotos", () => {
  it("doesn't ask a passport for a back", () => {
    expect(missingPhotos(makeKycReview())).toEqual([]);
  });

  it("lists every photo an ID card still needs", () => {
    const r = makeKycReview({ document: { type: "national_id", uploadedAt: "2026-11-30T15:55:00Z" }, images: { documentFront: null, documentBack: null, selfie: null } });
    expect(missingPhotos(r)).toEqual(["ID front", "ID back", "selfie"]);
  });
});

describe("autoChecks", () => {
  it("passes a complete, adult check", () => {
    const r = makeKycReview({ ageYears: 36, images: { documentFront: image, documentBack: null, selfie: image } });
    expect(autoChecks(r).map((c) => c.state)).toEqual(["pass", "pass", "pass", "pass"]);
    expect(state("photos", r)?.detail).toBe("Passport page and selfie.");
  });

  it("flags an under-18, and doesn't guess an unknown age", () => {
    expect(state("age", makeKycReview({ ageYears: 17 }))).toMatchObject({ state: "fail", detail: "17 years old: too young to invest." });
    expect(state("age", makeKycReview({ ageYears: null }))?.state).toBe("unknown");
  });

  it("names what an address lacks, or that there is none", () => {
    const partial = makeKycReview({ address: { line1: "12 Lake Road", line2: null, city: "", postcode: "", country: "BD" } });
    expect(state("address", partial)).toMatchObject({ state: "fail", detail: "Missing the city, postcode." });
    expect(state("address", makeKycReview({ address: null }))?.detail).toBe("No address given.");
  });

  it("fails missing personal details and photos", () => {
    const r = makeKycReview({
      personal: null,
      document: { type: "driving_licence", uploadedAt: "2026-11-30T15:55:00Z" },
      images: { documentFront: image, documentBack: image, selfie: null },
    });
    expect(state("details", r)?.state).toBe("fail");
    expect(state("photos", r)).toMatchObject({ state: "fail", detail: "Missing: selfie." });
  });

  it("describes a full ID card set", () => {
    const r = makeKycReview({ document: { type: "national_id", uploadedAt: "2026-11-30T15:55:00Z" }, images: { documentFront: image, documentBack: image, selfie: image } });
    expect(state("photos", r)?.detail).toBe("ID front, back and selfie.");
  });
});

describe("eyeChecks", () => {
  it("quotes the typed name when there is one", () => {
    expect(eyeChecks(makeKycReview())[0].label).toBe("The name on the ID reads “Amina Rahman”");
    expect(eyeChecks({ personal: null })[0].label).toBe("The name on the ID matches what they typed");
    expect(eyeChecks({ personal: null })).toHaveLength(4);
  });
});

describe("queuePosition", () => {
  it("places a check in the queue with its neighbours", () => {
    expect(queuePosition(["a", "b", "c"], "b")).toEqual({ index: 2, count: 3, previous: "a", next: "c" });
    expect(queuePosition(["a", "b"], "a")).toEqual({ index: 1, count: 2, previous: null, next: "b" });
    expect(queuePosition(["a"], "z")).toBeNull();
  });
});

describe("queueStats", () => {
  it("counts the late ones and finds the oldest", () => {
    expect(queueStats([{ waitingHours: 3 }, { waitingHours: 26 }, { waitingHours: 21 }, { waitingHours: 20 }])).toEqual({ late: 2, oldestHours: 26 });
    expect(queueStats([])).toEqual({ late: 0, oldestHours: null });
  });
});
