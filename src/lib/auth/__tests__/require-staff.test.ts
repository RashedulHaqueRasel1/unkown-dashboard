import { getViewer } from "@/lib/api/staff-data";
import { currentPortal } from "@/lib/auth/current-portal";
import { requireStaff } from "@/lib/auth/require-staff";
import { makeAdmin, makeCompanyUser } from "@/test/factories";

jest.mock("@/lib/api/staff-data", () => ({ getViewer: jest.fn() }));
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

beforeEach(() => portal.mockResolvedValue("admin"));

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

  it("lets an admin into the admin portal", async () => {
    viewer.mockResolvedValue({ state: "signed_in", user: makeAdmin() });
    await expect(requireStaff({ portal: "admin", permission: "withdrawal.approve" })).resolves.toMatchObject({ state: "signed_in" });
  });

  it("is a 404 when the account doesn't belong to this portal", async () => {
    viewer.mockResolvedValue({ state: "signed_in", user: makeCompanyUser() });
    await expect(requireStaff()).rejects.toThrow("notFound");
  });

  it("is a 404 on a page for the other portal", async () => {
    portal.mockResolvedValue("company");
    viewer.mockResolvedValue({ state: "signed_in", user: makeCompanyUser() });
    await expect(requireStaff({ portal: "admin" })).rejects.toThrow("notFound");
    await expect(requireStaff({ portal: "company" })).resolves.toMatchObject({ state: "signed_in" });
  });

  it("is a 404 without the page's permission", async () => {
    portal.mockResolvedValue("company");
    viewer.mockResolvedValue({ state: "signed_in", user: makeCompanyUser({ companyRole: "member", permissions: ["sales.write"] }) });
    await expect(requireStaff({ permission: "company.team.manage" })).rejects.toThrow("notFound");
  });
});
