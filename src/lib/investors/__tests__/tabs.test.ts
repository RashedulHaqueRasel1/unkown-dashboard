import { INVESTOR_TAB_KEYS, investorTabHref } from "@/lib/investors/tabs";

describe("investor tabs", () => {
  it("lists every tab but the profile", () => {
    expect(INVESTOR_TAB_KEYS).toEqual(["kyc", "wallet", "investments", "devices", "notes", "activity"]);
  });

  it("builds each tab's address", () => {
    expect(investorTabHref("a b", null)).toBe("/investors/a%20b");
    expect(investorTabHref("abc", "wallet")).toBe("/investors/abc/wallet");
  });
});
