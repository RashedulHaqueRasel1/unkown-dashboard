import { can, isAdmin, isCompanyOwner, showsTestControls } from "@/lib/permissions";
import { makeAdmin, makeCompanyUser } from "@/test/factories";

describe("can", () => {
  it("gives an admin with * every permission", () => {
    const admin = makeAdmin();
    expect(can(admin, "withdrawal.approve")).toBe(true);
    expect(can(admin, "company.team.manage")).toBe(true);
  });

  it("checks an admin with a list against that list (future roles)", () => {
    const reviewer = makeAdmin({ permissions: ["kyc.review"] });
    expect(can(reviewer, "kyc.review")).toBe(true);
    expect(can(reviewer, "withdrawal.approve")).toBe(false);
  });

  it("gives company users only their own list", () => {
    const member = makeCompanyUser({ companyRole: "member", permissions: ["product.create", "sales.write", "content.write"] });
    expect(can(member, "sales.write")).toBe(true);
    expect(can(member, "company.team.manage")).toBe(false);
  });

  it("never gives a company user an admin permission, even with *", () => {
    const odd = makeCompanyUser({ permissions: ["*", "withdrawal.approve"] });
    expect(can(odd, "withdrawal.approve")).toBe(false);
    expect(can(odd, "product.create")).toBe(true);
  });
});

describe("roles", () => {
  it("tells admins and company owners apart", () => {
    expect(isAdmin(makeAdmin())).toBe(true);
    expect(isAdmin(makeCompanyUser())).toBe(false);
    expect(isCompanyOwner(makeCompanyUser())).toBe(true);
    expect(isCompanyOwner(makeCompanyUser({ companyRole: "member" }))).toBe(false);
    expect(isCompanyOwner(makeAdmin())).toBe(false);
  });
});

describe("showsTestControls", () => {
  it("shows them only in a test environment, to someone allowed", () => {
    expect(showsTestControls(makeAdmin())).toBe(true);
    expect(showsTestControls(makeAdmin({ environment: "production" }))).toBe(false);
    expect(showsTestControls(makeCompanyUser())).toBe(false);
  });
});
