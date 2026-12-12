import { createCompany, setCompanyOwner, setCompanySuspended, startActingAs, stopActingAs, updateCompanyAdmin } from "@/actions/companies/manage";
import { clearActingAs, readActingAs, saveActingAs } from "@/lib/api/cookies";
import { getViewer } from "@/lib/api/staff-data";
import { emptyProfileInput } from "@/lib/companies/profile";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeAdmin, makeCompanyAdmin, makeCompanyUser } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/cookies");
jest.mock("@/lib/api/staff-data", () => ({ getViewer: jest.fn() }));
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));

const viewer = jest.mocked(getViewer);

describe("createCompany", () => {
  useApiMock();
  const input = { ...emptyProfileInput(), name: "SunHarvest Ltd", category: "agriculture", verified: true, trustChecks: ["registration" as const], registrationNumber: " C-1 ", ownerEmail: "Nadia@Sun.example", ownerName: "Nadia", reason: "Met at a trade fair." };

  it("checks every field first", async () => {
    await expect(createCompany({ ...emptyProfileInput(), verified: false, trustChecks: [], registrationNumber: "", ownerEmail: "x", ownerName: "", reason: "" })).resolves.toMatchObject({
      ok: false,
      error: { fields: { name: expect.any(String), category: expect.any(String), registrationNumber: expect.any(String), ownerEmail: expect.any(String), ownerName: expect.any(String), reason: expect.any(String) } },
    });
    expect(apiMock.callCount()).toBe(0);
  });

  it("sends the profile, the owner and the reason", async () => {
    apiMock.succeedsWith({ company: makeCompanyAdmin(), invite: { email: "nadia@sun.example", expiresAt: "2026-12-08T10:00:00Z" } }, 201);
    await expect(createCompany(input)).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toMatchObject({
      endpoint: "/admin/companies",
      method: "POST",
      data: { name: "SunHarvest Ltd", category: "agriculture", verified: true, trustChecks: ["registration"], registrationNumber: "C-1", ownerEmail: "nadia@sun.example", ownerName: "Nadia", reason: "Met at a trade fair.", countries: [] },
    });
  });
});

describe("updateCompanyAdmin", () => {
  useApiMock();

  it("sends only what changed, with the reason", async () => {
    apiMock.succeedsWith(makeCompanyAdmin());
    await updateCompanyAdmin("co_1", { verified: false, reason: "Documents expired." });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/companies/co_1", method: "PATCH", data: { verified: false, reason: "Documents expired." } });
    await updateCompanyAdmin("co_1", { slug: "dhaka-tea", registrationNumber: " C-2 ", reason: "Typo." });
    expect(apiMock.lastCall()).toMatchObject({ data: { slug: "dhaka-tea", registrationNumber: "C-2", reason: "Typo." } });
    await updateCompanyAdmin("co_1", { trustChecks: ["registration", "site_visit"], reason: "Visited the factory." });
    expect(apiMock.lastCall()).toMatchObject({ data: { trustChecks: ["registration", "site_visit"], reason: "Visited the factory." } });
  });

  it("checks the address name, registration number and reason", async () => {
    await expect(updateCompanyAdmin("co_1", { slug: "Dhaka Tea", registrationNumber: " ", reason: "" })).resolves.toMatchObject({
      error: { fields: { slug: expect.any(String), registrationNumber: expect.any(String), reason: expect.any(String) } },
    });
    await expect(updateCompanyAdmin("", { reason: "x" })).resolves.toMatchObject({ error: { code: "not_found" } });
  });
});

describe("suspend, reactivate and owner", () => {
  useApiMock();

  it("suspends and reactivates with a reason", async () => {
    await expect(setCompanySuspended("co_1", true, "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(setCompanySuspended("", true, "x")).resolves.toMatchObject({ error: { code: "not_found" } });
    apiMock.succeedsWith(makeCompanyAdmin({ status: "suspended" }));
    await setCompanySuspended("co_1", true, "Unpaid fees.");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/companies/co_1/suspend", method: "POST", data: { reason: "Unpaid fees." } });
    await setCompanySuspended("co_1", false, "Paid.");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/companies/co_1/reactivate" });
  });

  it("sets a new owner", async () => {
    await expect(setCompanyOwner("co_1", { email: "x", name: "", reason: "" })).resolves.toMatchObject({ error: { fields: { email: expect.any(String), name: expect.any(String), reason: expect.any(String) } } });
    await expect(setCompanyOwner("", { email: "a@b.co", name: "A", reason: "x" })).resolves.toMatchObject({ error: { code: "not_found" } });
    apiMock.succeedsWith({ email: "karim@dhakatea.example", expiresAt: "2026-12-08T10:00:00Z" }, 201);
    await expect(setCompanyOwner("co_1", { email: "Karim@DhakaTea.example", name: " Karim ", reason: "Rahim left." })).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/companies/co_1/owner", method: "POST", data: { email: "karim@dhakatea.example", name: "Karim", reason: "Rahim left." } });
  });
});

describe("acting as a company", () => {
  useApiMock();
  beforeEach(() => {
    jest.mocked(saveActingAs).mockReset();
    jest.mocked(clearActingAs).mockReset();
  });

  it("starts for an admin who may manage companies, after checking the company exists", async () => {
    viewer.mockResolvedValue({ state: "signed_in", user: makeAdmin() });
    apiMock.succeedsWith(makeCompanyAdmin());
    await expect(startActingAs("co_1")).resolves.toEqual({ ok: true, data: { id: "co_1", name: "Dhaka Tea Co" } });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/companies/co_1", method: "GET" });
    expect(saveActingAs).toHaveBeenCalledWith({ id: "co_1", name: "Dhaka Tea Co" });
  });

  it("refuses anyone else, and a company that isn't there", async () => {
    viewer.mockResolvedValue({ state: "signed_in", user: makeCompanyUser() });
    await expect(startActingAs("co_1")).resolves.toMatchObject({ ok: false, error: { code: "forbidden" } });
    viewer.mockResolvedValue({ state: "signed_out" });
    await expect(startActingAs("co_1")).resolves.toMatchObject({ ok: false, error: { code: "forbidden" } });
    await expect(startActingAs("")).resolves.toMatchObject({ ok: false, error: { code: "not_found" } });

    viewer.mockResolvedValue({ state: "signed_in", user: makeAdmin() });
    apiMock.failsWith({ code: "not_found" }, 404);
    await expect(startActingAs("co_9")).resolves.toMatchObject({ ok: false });
    expect(saveActingAs).not.toHaveBeenCalled();
  });

  it("stops and says which company it was", async () => {
    jest.mocked(readActingAs).mockResolvedValue({ id: "co_1", name: "Dhaka Tea Co" });
    await expect(stopActingAs()).resolves.toEqual({ ok: true, data: { id: "co_1", name: "Dhaka Tea Co" } });
    expect(clearActingAs).toHaveBeenCalled();
  });
});
