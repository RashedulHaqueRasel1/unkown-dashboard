import { readActingAs } from "@/lib/api/cookies";
import { getViewer } from "@/lib/api/staff-data";
import { currentPortal } from "@/lib/auth/current-portal";
import { requireStaff, seesCompany } from "@/lib/auth/require-staff";
import { makeAdmin, makeCompanyUser } from "@/test/factories";

jest.mock("@/lib/api/staff-data", () => ({ getViewer: jest.fn() }));
jest.mock("@/lib/api/cookies", () => ({ readActingAs: jest.fn() }));
jest.mock("@/lib/auth/current-portal", () => ({ currentPortal: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: jest.fn((to: string) => {
    throw new Error(`redirect:${to}`);
  }),
  notFound: jest.fn(() => {
    throw new Error("notFound");
  }),
}));

const viewer = jest.mocked(getViewer);
const portal = jest.mocked(currentPortal);
const acting = jest.mocked(readActingAs);
const dhaka = { id: "co_1", name: "Dhaka Tea Co" };

beforeEach(() => {
  portal.mockResolvedValue("admin");
  acting.mockResolvedValue(null);
});

describe("requireStaff", () => {
  it("sends a signed-out visitor to sign in", async () => {
    viewer.mockResolvedValue({ state: "signed_out" });
    await expect(requireStaff()).rejects.toThrow("redirect:/login");
  });

  it("passes an unavailable account through, for the error state", async () => {
    const unavailable = { state: "unavailable" as const, error: { code: "server_error", message: "Down." } };
    viewer.mockResolvedValue(unavailable);
    await expect(requireStaff()).resolves.toBe(unavailable);
  });

  it("lets an admin into admin screens, with who they act as", async () => {
    viewer.mockResolvedValue({ state: "signed_in", user: makeAdmin() });
    await expect(requireStaff({ area: "admin", permission: "withdrawal.approve" })).resolves.toEqual({ state: "signed_in", user: makeAdmin(), actingAs: null });
    acting.mockResolvedValue(dhaka);
    await expect(requireStaff({ area: "admin" })).resolves.toMatchObject({ actingAs: dhaka });
  });

  it("is a 404 when the account doesn't belong to this portal", async () => {
    viewer.mockResolvedValue({ state: "signed_in", user: makeCompanyUser() });
    await expect(requireStaff()).rejects.toThrow("notFound");
  });

  it("lets company users and acting admins into company screens, and nobody else", async () => {
    viewer.mockResolvedValue({ state: "signed_in", user: makeAdmin() });
    await expect(requireStaff({ area: "company" })).rejects.toThrow("notFound");
    acting.mockResolvedValue(dhaka);
    await expect(requireStaff({ area: "company", permission: "company.team.manage" })).resolves.toMatchObject({ actingAs: dhaka });

    portal.mockResolvedValue("company");
    viewer.mockResolvedValue({ state: "signed_in", user: makeCompanyUser() });
    await expect(requireStaff({ area: "company" })).resolves.toMatchObject({ actingAs: null });
    await expect(requireStaff({ area: "admin" })).rejects.toThrow("notFound");
  });

  it("ignores an acting-as cookie on a company account", async () => {
    acting.mockClear();
    portal.mockResolvedValue("company");
    acting.mockResolvedValue(dhaka);
    viewer.mockResolvedValue({ state: "signed_in", user: makeCompanyUser() });
    await expect(requireStaff()).resolves.toMatchObject({ actingAs: null });
    expect(acting).not.toHaveBeenCalled();
  });

  it("is a 404 without the page's permission", async () => {
    portal.mockResolvedValue("company");
    viewer.mockResolvedValue({ state: "signed_in", user: makeCompanyUser({ companyRole: "member", permissions: ["sales.write"] }) });
    await expect(requireStaff({ permission: "company.team.manage" })).rejects.toThrow("notFound");
  });
});

describe("seesCompany", () => {
  it("is true for company users and admins acting as one", () => {
    expect(seesCompany(makeCompanyUser(), null)).toBe(true);
    expect(seesCompany(makeAdmin(), dhaka)).toBe(true);
    expect(seesCompany(makeAdmin(), null)).toBe(false);
  });
});
