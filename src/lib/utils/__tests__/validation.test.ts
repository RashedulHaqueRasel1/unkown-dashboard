import { asText, isAuthCode, isEmail, isFilled, isLongEnoughPassword, isToken } from "@/lib/utils/validation";

describe("validation", () => {
  it("isFilled wants a non-blank string", () => {
    expect(isFilled("a")).toBe(true);
    expect(isFilled("  ")).toBe(false);
    expect(isFilled(undefined)).toBe(false);
  });

  it("isEmail wants something@something.tld", () => {
    expect(isEmail(" arif@example.com ")).toBe(true);
    expect(isEmail("arif@example")).toBe(false);
    expect(isEmail("arif example.com")).toBe(false);
    expect(isEmail(`${"a".repeat(250)}@x.co`)).toBe(false);
    expect(isEmail(42)).toBe(false);
  });

  it("isAuthCode wants exactly six digits", () => {
    expect(isAuthCode("492013")).toBe(true);
    expect(isAuthCode("49201")).toBe(false);
    expect(isAuthCode("49201a")).toBe(false);
    expect(isAuthCode(492013)).toBe(false);
  });

  it("isLongEnoughPassword wants 12 characters", () => {
    expect(isLongEnoughPassword("a".repeat(12))).toBe(true);
    expect(isLongEnoughPassword("a".repeat(11))).toBe(false);
    expect(isLongEnoughPassword(null)).toBe(false);
  });

  it("isToken wants a filled, sane-length string", () => {
    expect(isToken("chl_1")).toBe(true);
    expect(isToken("")).toBe(false);
    expect(isToken("x".repeat(501))).toBe(false);
  });
});

describe("asText", () => {
  it("keeps strings, blanks anything else and drops unknown fields", () => {
    expect(asText({ a: "x", b: 3, c: true, extra: "y" }, { a: "", b: "", c: false, d: "" })).toEqual({ a: "x", b: "", c: true, d: "" });
    expect(asText(null, { a: "", on: false })).toEqual({ a: "", on: false });
  });
});
