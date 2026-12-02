import { inviteAdmin, resetStaffTwoFactor, setAdminSuspended } from "@/actions/admins/admins";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeAdmin } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const notFound = { ok: false, error: { code: "not_found" } };

describe("admin actions", () => {
  useApiMock();

  it("invites an admin with a code, after checking the fields", async () => {
    apiMock.succeedsWith({ email: "nabila@example.com", name: "Nabila", expiresAt: "2026-12-10T09:00:00Z" }, 201);
    await expect(inviteAdmin({ email: " Nabila@Example.com ", name: " Nabila " })).resolves.toMatchObject({ ok: true, data: { email: "nabila@example.com" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/admins/invites", method: "POST", data: { email: "nabila@example.com", name: "Nabila" }, stepUpToken: "stp_1" });
    await expect(inviteAdmin({ email: "bad", name: "" })).resolves.toMatchObject({ error: { fields: { email: expect.any(String), name: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(1);
  });

  it("suspends and lets back in, with a reason and a code", async () => {
    apiMock.succeedsWith(makeAdmin({ id: "stf_2", status: "suspended" }));
    await setAdminSuspended("stf_2", true, " Left the company. ");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/admins/stf_2", method: "PATCH", data: { status: "suspended", reason: "Left the company." }, stepUpToken: "stp_1" });
    apiMock.succeedsWith(makeAdmin({ id: "stf_2" }));
    await setAdminSuspended("stf_2", false, "Back from leave.");
    expect(apiMock.lastCall().data).toEqual({ status: "active", reason: "Back from leave." });
    await expect(setAdminSuspended("stf_2", true, "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(setAdminSuspended("", true, "x")).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(2);
  });

  it("passes on the API's refusal to suspend the last admin", async () => {
    apiMock.failsWith({ code: "last_admin", message: "The last active admin can't be suspended." }, 422);
    await expect(setAdminSuspended("stf_1", true, "Testing.")).resolves.toMatchObject({ ok: false, error: { code: "last_admin" } });
  });

  it("resets two-step sign-in for anyone on the staff, with a reason and a code", async () => {
    apiMock.succeedsWith(null, 204);
    await expect(resetStaffTwoFactor("stf_7", " Lost phone. ")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/admins/stf_7/reset-2fa", method: "POST", data: { reason: "Lost phone." }, stepUpToken: "stp_1" });
    await expect(resetStaffTwoFactor("stf_7", " ")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(resetStaffTwoFactor("", "x")).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(1);
  });
});
