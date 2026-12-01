import { parseActingAs, serializeActingAs } from "@/lib/api/acting";
import { fileError, fileHint } from "@/lib/companies/files";
import { COMPANY_CATEGORIES, applicationStatus, categoryOptions, companyStatus } from "@/lib/companies/labels";
import { emptyProfileInput, profileErrors, profileToInput, setupChecklist, toProfileChanges } from "@/lib/companies/profile";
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