import { approveApplication, markApplicationDuplicate, rejectApplication, requestApplicationInfo } from "@/actions/applications/decisions";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeApplication, makeCompanyAdmin } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));

describe("application decisions", () => {
  useApiMock();

  it("approves with the owner's details and an optional note", async () => {
    apiMock.succeedsWith({ company: makeCompanyAdmin(), invite: { email: "nadia@sunharvest.example", expiresAt: "2026-12-08T10:00:00Z" } });
    await expect(approveApplication("app_12", { ownerEmail: " Nadia@SunHarvest.example ", ownerName: " Nadia Karim ", reason: " " })).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/applications/app_12/approve",
      method: "POST",
      data: { ownerEmail: "nadia@sunharvest.example", ownerName: "Nadia Karim", reason: null },
    });
  });

  it("checks the owner's details first", async () => {
    await expect(approveApplication("app_12", { ownerEmail: "nadia", ownerName: "", reason: "x".repeat(501) })).resolves.toMatchObject({
      ok: false,
      error: { fields: { ownerEmail: expect.any(String), ownerName: "Enter the owner's name.", reason: expect.stringMatching(/500/) } },
    });
    await expect(approveApplication("", { ownerEmail: "a@b.co", ownerName: "A", reason: "" })).resolves.toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("explains an application someone already decided", async () => {
    apiMock.failsWith({ code: "already_decided" }, 409);
    await expect(approveApplication("app_12", { ownerEmail: "a@b.co", ownerName: "A", reason: "" })).resolves.toMatchObject({ error: { message: expect.stringMatching(/already decided/) } });
  });

  it("asks for more information with 10 to 2,000 characters", async () => {
    await expect(requestApplicationInfo("app_12", "short")).resolves.toMatchObject({ error: { fields: { message: expect.stringMatching(/at least 10/) } } });
    await expect(requestApplicationInfo("app_12", "x".repeat(2001))).resolves.toMatchObject({ error: { fields: { message: expect.stringMatching(/2,000/) } } });
    await expect(requestApplicationInfo("", "long enough message")).resolves.toMatchObject({ error: { code: "not_found" } });

    apiMock.succeedsWith(makeApplication({ status: "waiting_for_company" }));
    await expect(requestApplicationInfo("app_12", "  Please send your registration certificate. ")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/applications/app_12/request-info", method: "POST", data: { message: "Please send your registration certificate." } });
  });

  it("rejects only with a reason", async () => {
    await expect(rejectApplication("app_12", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(rejectApplication("", "Out of scope.")).resolves.toMatchObject({ error: { code: "not_found" } });
    apiMock.succeedsWith(makeApplication({ status: "rejected" }));
    await rejectApplication("app_12", " We only list companies with a year of sales. ");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/applications/app_12/reject", data: { reason: "We only list companies with a year of sales." } });
  });

  it("marks a duplicate of a chosen record", async () => {
    await expect(markApplicationDuplicate("app_12", "")).resolves.toMatchObject({ error: { fields: { duplicateOfId: expect.any(String) } } });
    await expect(markApplicationDuplicate("", "app_3")).resolves.toMatchObject({ error: { code: "not_found" } });
    apiMock.succeedsWith(makeApplication({ status: "duplicate" }));
    await markApplicationDuplicate("app_12", "app_3");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/applications/app_12/mark-duplicate", method: "POST", data: { duplicateOfId: "app_3" } });
  });
});
