import { isNavActive, navFor, roleLabel, titleFor } from "@/lib/navigation/console";
import { makeAdmin, makeCompanyUser } from "@/test/factories";

const labels = (groups: ReturnType<typeof navFor>) => groups.flatMap((g) => g.items.map((i) => i.label));

describe("navFor", () => {
  it("gives an admin every admin group", () => {
    const groups = navFor(makeAdmin());
    expect(groups.map((g) => g.label)).toEqual([null, "Companies", "Products", "Investors", "Money", "Platform"]);
    expect(labels(groups)).toContain("Withdrawals");
    expect(labels(groups)).not.toContain("Team");
  });

  it("gives a company owner the whole company menu", () => {
    expect(labels(navFor(makeCompanyUser()))).toEqual([
      "Dashboard",
      "Products",
      "Sales data",
      "Updates",
      "Questions",
      "Requests",
      "Funding",
      "Company profile",
      "Team",
      "Activity",
    ]);
  });

  it("hides what a company member can't do", () => {
    const member = makeCompanyUser({ companyRole: "member", permissions: ["product.create", "product.edit_draft", "sales.write", "content.write"] });
    expect(labels(navFor(member))).toEqual(["Dashboard", "Products", "Sales data", "Updates", "Questions"]);
  });

  it("drops groups left empty for an admin with few permissions", () => {
    const groups = navFor(makeAdmin({ permissions: ["kyc.review"] }));
    expect(groups.map((g) => g.label)).toEqual(["Investors"]);
    expect(labels(groups)).toEqual(["Identity checks"]);
  });
});

describe("isNavActive", () => {
  it("matches the dashboard exactly and sections by prefix", () => {
    expect(isNavActive("/", "/")).toBe(true);
    expect(isNavActive("/inbox", "/")).toBe(false);
    expect(isNavActive("/investors/inv_1", "/investors")).toBe(true);
    expect(isNavActive("/investors-old", "/investors")).toBe(false);
    expect(isNavActive(null, "/")).toBe(false);
  });
});

describe("titleFor", () => {
  it("names the page after its menu item", () => {
    const groups = navFor(makeAdmin());
    expect(titleFor("/withdrawals/wd_9", groups)).toBe("Withdrawals");
    expect(titleFor("/", groups)).toBe("Dashboard");
    expect(titleFor("/somewhere-else", groups)).toBe("Dashboard");
  });
});

describe("roleLabel", () => {
  it("says who this is", () => {
    expect(roleLabel(makeAdmin())).toBe("Admin");
    expect(roleLabel(makeCompanyUser())).toBe("Owner · Dhaka Tea Co");
    expect(roleLabel(makeCompanyUser({ companyRole: "member" }))).toBe("Member · Dhaka Tea Co");
    expect(roleLabel(makeCompanyUser({ company: null }))).toBe("Owner");
  });
});
