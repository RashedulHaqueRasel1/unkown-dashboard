import { parseActingAs, serializeActingAs } from "@/lib/api/acting";
import { fileError, fileHint } from "@/lib/companies/files";
import { COMPANY_CATEGORIES, applicationStatus, categoryOptions, companyStatus } from "@/lib/companies/labels";
import { LEGAL_STRUCTURES, TRUST_CHECKS, legalStructureLabel } from "@/lib/companies/labels";
import { LEADERS_MAX, emptyProfileInput, profileEditors, profileErrors, profileStrength, profileToInput, setupChecklist, toProfileChanges, type ProfileInput } from "@/lib/companies/profile";
import { makeProfile } from "@/test/factories";

describe("profile form", () => {
  it("round-trips a saved profile through the form", () => {
    const profile = makeProfile();
    const input = profileToInput(profile);
    expect(input).toMatchObject({ foundedYear: "2018", employees: "85", valuation: "4200000", salesChannels: "Retail shops\nOnline" });
    expect(toProfileChanges(input)).toEqual({
      name: "Dhaka Tea Co",
      category: "food_and_drink",
      countries: ["BD", "GB"],
      foundedYear: 2018,
      employees: 85,
      about: "We grow, pack and sell black tea.",
      salesChannels: ["Retail shops", "Online"],
      valuationCents: 420000000,
      website: "https://dhakatea.example",
      logoFileId: "fil_3",
      documents: [{ fileId: "fil_9", title: "Company registration" }],
      legalName: "Dhaka Tea Company Limited",
      tagline: "Black tea, grown and packed in Sylhet.",
      legalStructure: "private_limited",
      tradeLicenseNumber: "TRAD/DNCC/012345",
      taxId: "123456789012",
      address: { line: "House 12, Road 5", city: "Dhaka", postalCode: "1212", country: "BD" },
      contactEmail: "investors@dhakatea.example",
      contactPhone: "+8801712345678",
      socialLinks: { linkedin: "https://linkedin.com/company/dhakatea" },
      leaders: [{ name: "Nadia Rahman", role: "Managing Director", linkedinUrl: null }],
      certifications: ["BSTI"],
      annualRevenueCents: 125000000,
      auditor: "Rahman Rahman Huq",
      bankName: "BRAC Bank",
    });
  });

  it("sends empty optional fields as null and splits channels on commas and lines", () => {
    const empty = profileToInput(makeProfile({ category: null, foundedYear: null, employees: null, about: null, valuationCents: null, website: null }));
    expect(empty).toMatchObject({ category: "", foundedYear: "", employees: "", about: "", valuation: "", website: "" });
    const changes = toProfileChanges({ ...emptyProfileInput(), name: " Tea ", salesChannels: "Shops, Online\n\nExport" });
    expect(changes).toMatchObject({ name: "Tea", category: null, foundedYear: null, employees: null, about: null, valuationCents: null, website: null, salesChannels: ["Shops", "Online", "Export"] });
  });

  it("explains every field that can't be sent", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    expect(profileErrors({ ...emptyProfileInput(), name: "Tea" }, now)).toEqual({});
    expect(profileErrors(null)).toEqual({ name: "Enter the company's name." });
    expect(
      profileErrors(
        { ...emptyProfileInput(), name: " ", foundedYear: "1700", employees: "-3", valuation: "lots", about: "x".repeat(2001), website: "dhakatea.example" },
        now,
      ),
    ).toEqual({
      name: "Enter the company's name.",
      foundedYear: "Enter a year between 1800 and 2026, like 2018.",
      employees: "Enter a whole number, like 85.",
      valuation: "Enter an amount in dollars, like 4,200,000.",
      about: "Keep this under 2,000 characters.",
      website: "Enter the full address, starting with https://",
    });
    expect(profileErrors({ foundedYear: "2027" }, now)).toHaveProperty("foundedYear");
  });

  it("lists the owner's first steps and which are done", () => {
    const fresh = makeProfile({ logoFileId: null, about: " ", productCount: 0 });
    expect(setupChecklist(fresh, 1).map((s) => s.done)).toEqual([false, false, false, false]);
    expect(setupChecklist(makeProfile(), 2).every((s) => s.done)).toBe(true);
  });
});

describe("trust profile", () => {
  it("checks contact details, social pages and leaders", () => {
    const input: ProfileInput = {
      ...emptyProfileInput(),
      name: "Tea",
      tagline: "x".repeat(141),
      legalStructure: "corporation",
      contactEmail: "not-an-email",
      contactPhone: "call me",
      annualRevenue: "lots",
      socialLinks: { ...emptyProfileInput().socialLinks, facebook: "facebook.com/tea" },
      leaders: [
        { name: "", role: "", linkedinUrl: "" },
        { name: "Nadia", role: "", linkedinUrl: "linkedin" },
        { name: "", role: "CFO", linkedinUrl: "" },
      ],
    };
    expect(profileErrors(input)).toEqual({
      tagline: "Keep this under 140 characters.",
      legalStructure: "Choose a legal structure.",
      contactEmail: "Enter an email address, like hello@company.com.",
      contactPhone: "Enter the number with its country code, like +8801712345678.",
      annualRevenue: "Enter an amount in dollars, like 1,250,000.",
      "socialLinks.facebook": "Enter the full address, starting with https://",
      "leaders.1.role": "Enter their role, like Managing Director.",
      "leaders.1.linkedinUrl": "Enter the full address, starting with https://",
      "leaders.2.name": "Enter their name.",
    });
    const many = { ...emptyProfileInput(), name: "Tea", leaders: Array.from({ length: LEADERS_MAX + 1 }, () => ({ name: "A", role: "B", linkedinUrl: "" })) };
    expect(profileErrors(many)).toHaveProperty("leaders");
  });

  it("drops blank leaders and empty social pages when sending", () => {
    const changes = toProfileChanges({
      ...emptyProfileInput(),
      name: "Tea",
      contactEmail: " Hello@Tea.Example ",
      certifications: "ISO 9001, Halal",
      annualRevenue: "1,250,000",
      socialLinks: { ...emptyProfileInput().socialLinks, x: " https://x.com/tea " },
      leaders: [{ name: " Nadia ", role: " MD ", linkedinUrl: "" }, { name: "", role: "", linkedinUrl: "" }],
    });
    expect(changes).toMatchObject({
      contactEmail: "hello@tea.example",
      certifications: ["ISO 9001", "Halal"],
      annualRevenueCents: 125000000,
      socialLinks: { x: "https://x.com/tea" },
      leaders: [{ name: "Nadia", role: "MD", linkedinUrl: null }],
      legalStructure: null,
      address: { line: null, city: null, postalCode: null, country: null },
    });
  });

  it("scores how complete the profile is", () => {
    const empty = profileStrength(emptyProfileInput());
    expect(empty).toMatchObject({ score: 0, level: "weak" });
    expect(empty.items.every((i) => !i.done)).toBe(true);
    const full = profileStrength({ ...profileToInput(makeProfile()), about: "We grow, pack and sell black tea from our own gardens in Sylhet, to shops across Bangladesh." });
    expect(full).toMatchObject({ score: 100, level: "strong" });
    const half = profileStrength({ ...emptyProfileInput(), legalName: "A", legalStructure: "llp", tradeLicenseNumber: "1", addressLine: "x", city: "y", hqCountry: "BD", contactEmail: "a@b.co", contactPhone: "+1", website: "https://a.co" });
    expect(half).toMatchObject({ score: 55, level: "good" });
  });

  it("edits countries, social pages and leaders through one setter", () => {
    let values = emptyProfileInput();
    const set = <K extends keyof ProfileInput>(key: K, value: ProfileInput[K]) => {
      values = { ...values, [key]: value };
    };
    profileEditors(values, set).toggleCountry("BD");
    profileEditors(values, set).toggleCountry("BD");
    profileEditors(values, set).setSocial("youtube", "https://youtube.com/@tea");
    profileEditors(values, set).addLeader();
    profileEditors(values, set).setLeader(0, "role", "Founder");
    expect(values).toMatchObject({ countries: [], socialLinks: { youtube: "https://youtube.com/@tea" }, leaders: [{ name: "", role: "Founder", linkedinUrl: "" }] });
    profileEditors(values, set).removeLeader(0);
    expect(values.leaders).toEqual([]);
    values = { ...values, leaders: Array.from({ length: LEADERS_MAX }, () => ({ name: "", role: "", linkedinUrl: "" })) };
    profileEditors(values, set).addLeader();
    expect(values.leaders).toHaveLength(LEADERS_MAX);
  });

  it("names legal structures and checks", () => {
    expect(legalStructureLabel("llp")).toBe("Limited liability partnership");
    expect(legalStructureLabel(null)).toBeNull();
    expect(LEGAL_STRUCTURES).toHaveLength(6);
    expect(TRUST_CHECKS.map((c) => c.value)).toContain("owner_identity");
  });
});

describe("files", () => {
  it("checks the type and size for each purpose", () => {
    expect(fileError("logo", { type: "image/png", size: 1000 })).toBeNull();
    expect(fileError("logo", { type: "image/jpeg", size: 1000 })).toMatch(/PNG, WebP or SVG/);
    expect(fileError("document", { type: "application/pdf", size: 0 })).toBe("This file is empty.");
    expect(fileError("document", { type: "application/pdf", size: 11 * 1024 * 1024 })).toMatch(/up to 10\.0 MB/);
    expect(fileHint("product_image")).toBe("JPEG, PNG or WebP, up to 5.0 MB.");
  });
});

describe("labels", () => {
  it("names statuses, falling back for unknown ones", () => {
    expect(applicationStatus("waiting_for_company").label).toBe("Waiting for company");
    expect(applicationStatus("nope" as never).label).toBe("Waiting");
    expect(companyStatus("suspended").tone).toBe("danger");
    expect(companyStatus("nope" as never).label).toBe("Active");
  });
});

describe("acting-as cookie", () => {
  it("round-trips the company and rejects anything else", () => {
    const value = serializeActingAs({ id: "co_1", name: "Dhaka Tea Co" });
    expect(parseActingAs(value)).toEqual({ id: "co_1", name: "Dhaka Tea Co" });
    expect(parseActingAs(undefined)).toBeNull();
    expect(parseActingAs("not json")).toBeNull();
    expect(parseActingAs("null")).toBeNull();
    expect(parseActingAs(JSON.stringify({ id: "", name: "x" }))).toBeNull();
    expect(parseActingAs(JSON.stringify({ id: "x".repeat(101), name: "x" }))).toBeNull();
    expect(parseActingAs(JSON.stringify({ id: "co_1" }))).toBeNull();
  });
});

describe("categoryOptions", () => {
  const humanize = (id: string) => `H:${id}`;

  it("is the fixed list when the value is empty or already in it", () => {
    expect(categoryOptions("", humanize)).toBe(COMPANY_CATEGORIES);
    expect(categoryOptions("food_and_drink", humanize)).toBe(COMPANY_CATEGORIES);
  });

  it("keeps a saved value that isn't in the list, first", () => {
    const options = categoryOptions("pet_supplies", humanize);
    expect(options[0]).toEqual({ value: "pet_supplies", label: "H:pet_supplies" });
    expect(options).toHaveLength(COMPANY_CATEGORIES.length + 1);
  });
});