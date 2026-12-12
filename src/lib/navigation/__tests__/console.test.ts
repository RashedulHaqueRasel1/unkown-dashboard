import { consoleCaption, isAdminOnlyPath, isCompanyOnlyPath, isNavActive, navFor, roleLabel, titleFor } from "@/lib/navigation/console";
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

  it("gives an admin acting as a company the company's whole menu", () => {
    expect(labels(navFor(makeAdmin(), { id: "co_1", name: "Dhaka Tea Co" }))).toEqual(labels(navFor(makeCompanyUser())));
    expect(roleLabel(makeAdmin(), { id: "co_1", name: "Dhaka Tea Co" })).toBe("Admin · acting as Dhaka Tea Co");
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

describe("isAdminOnlyPath", () => {
  it("is true under admin-only sections, at any depth", () => {
    for (const path of ["/applications", "/applications/app_1", "/companies", "/companies/new", "/investors", "/audit-log"]) {
      expect(isAdminOnlyPath(path)).toBe(true);
    }
  });

  it("is false for the dashboard, shared sections and company sections", () => {
    for (const path of ["/", "/products", "/products/prd_1", "/sales-data", "/team", "/profile", "/login", "/invite/abc"]) {
      expect(isAdminOnlyPath(path)).toBe(false);
    }
  });

  it("matches whole sections only", () => {
    expect(isAdminOnlyPath("/companies-x")).toBe(false);
  });
});

describe("isCompanyOnlyPath", () => {
  it("is true under the company's own sections, at any depth", () => {
    for (const path of ["/team", "/profile", "/updates", "/questions", "/requests", "/funding", "/activity", "/activity/export"]) {
      expect(isCompanyOnlyPath(path)).toBe(true);
    }
  });

  it("is false for the dashboard, shared sections and admin sections", () => {
    for (const path of ["/", "/products", "/products/prd_1", "/sales-data", "/companies", "/audit-log", "/login", "/team-x"]) {
      expect(isCompanyOnlyPath(path)).toBe(false);
    }
  });
});

describe("consoleCaption", () => {
  it("names the console, the company, or the company an admin acts as", () => {
    expect(consoleCaption(makeAdmin())).toBe("Admin console");
    expect(consoleCaption(makeAdmin(), { id: "co_1", name: "Dhaka Tea Co" })).toBe("Dhaka Tea Co");
    expect(consoleCaption(makeCompanyUser())).toBe("Dhaka Tea Co");
    expect(consoleCaption(makeCompanyUser({ company: null }))).toBe("Company portal");
  });
});
