import { countries } from "@/lib/utils/countries";

describe("countries", () => {
  it("uses ISO 3166-1 alpha-2 codes", () => {
    for (const c of countries) expect(c.code).toMatch(/^[A-Z]{2}$/);
  });

  it("has no duplicate codes", () => {
    const codes = countries.map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("gives every country a name", () => {
    for (const c of countries) expect(c.name.trim()).not.toBe("");
  });
});
