import { isApiConfigured } from "@/lib/api/config";
import { getApplication, getApplications, getCompanies, getCompany, getCompanyProfile, getTeam } from "@/lib/api/company-data";
import { application, applicationDetail, companyAdmin, page, storedFile, teamList } from "@/lib/api/schemas/companies";
import { apiWrite, explain, noContent, reasonError } from "@/lib/api/write";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeApplication, makeApplicationDetail, makeCompanyAdmin, makeProfile, makeStoredFile, makeTeamMember } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

const configured = jest.mocked(isApiConfigured);
const query = { status: "received", q: null, sort: null, cursor: null, limit: 25 };

beforeEach(() => configured.mockReturnValue(true));

describe("company reads", () => {
  useApiMock();

  it("lists applications and companies with their total", async () => {
    apiMock.succeedsWith({ data: [makeApplication()], nextCursor: "c2", total: 31 });
    await expect(getApplications(query)).resolves.toMatchObject({ ok: true, data: { data: [makeApplication()], nextCursor: "c2", total: 31 } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/applications?status=received&limit=25" });

    apiMock.succeedsWith({ data: [makeCompanyAdmin()], nextCursor: null });
    await expect(getCompanies({ ...query, status: null })).resolves.toMatchObject({ ok: true, data: { total: null } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/companies?limit=25" });
  });

  it("reads one application and one company", async () => {
    apiMock.succeedsWith(makeApplicationDetail());
    await expect(getApplication("app 12")).resolves.toMatchObject({ ok: true, data: makeApplicationDetail() });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/applications/app%2012" });

    apiMock.succeedsWith(makeCompanyAdmin());
    await expect(getCompany("co_1")).resolves.toMatchObject({ ok: true });
  });

  it("reads the company's own profile and team, or another company's team as an admin", async () => {
    apiMock.succeedsWith(makeProfile());
    await expect(getCompanyProfile()).resolves.toMatchObject({ ok: true, data: makeProfile() });

    apiMock.succeedsWith([makeTeamMember()]);
    await getTeam();
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/team" });
    await getTeam("co_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/team", actAsCompany: "co_1" });
  });

  it("shows the not-connected error without an API", async () => {
    configured.mockReturnValue(false);
    await expect(getCompanyProfile()).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });
});

describe("company decoders", () => {
  it("decode pages, keeping a sane total only", () => {
    expect(page(application)({ data: [], nextCursor: null, total: "31" })).toEqual({ ok: true, value: { data: [], nextCursor: null, total: null } });
    expect(page(application)({ data: null, nextCursor: null })).toMatchObject({ ok: false, path: "$.data" });
  });

  it("decode an unknown sector as other", () => {
    const res = application({ ...makeApplication(), company: { ...makeApplication().company, sector: "space" } });
    expect(res).toMatchObject({ ok: true, value: { company: { sector: "other" } } });
  });

  it("decode duplicates, companies, files and either shape of team", () => {
    const detail = makeApplicationDetail({ duplicates: [{ kind: "company", id: "co_1", name: "Dhaka Tea Co", status: "active", matchedOn: ["registrationNumber"] }] });
    expect(applicationDetail(detail)).toEqual({ ok: true, value: detail });
    expect(companyAdmin(makeCompanyAdmin())).toEqual({ ok: true, value: makeCompanyAdmin() });
    expect(storedFile(makeStoredFile())).toEqual({ ok: true, value: makeStoredFile() });
    expect(teamList([makeTeamMember()])).toEqual({ ok: true, value: [makeTeamMember()] });
    expect(teamList({ data: [makeTeamMember()], nextCursor: null })).toEqual({ ok: true, value: [makeTeamMember()] });
    expect(teamList({ data: "x" })).toMatchObject({ ok: false });
  });

  it("loads a company from before the trust profile, and drops what it doesn't know", () => {
    const { legalName, address, socialLinks, leaders, trustChecks, certifications, ...old } = makeCompanyAdmin();
    void [legalName, address, socialLinks, leaders, trustChecks, certifications];
    expect(companyAdmin(old)).toMatchObject({
      ok: true,
      value: { legalName: null, address: { line: null, city: null, postalCode: null, country: null }, socialLinks: {}, leaders: [], trustChecks: [], certifications: [] },
    });
    const odd = companyAdmin({ ...makeCompanyAdmin(), socialLinks: { linkedin: "https://l.in/a", myspace: "x", x: 3 }, trustChecks: ["tax", "mind_reading"], legalStructure: "guild" });
    expect(odd).toMatchObject({ ok: true, value: { socialLinks: { linkedin: "https://l.in/a" }, trustChecks: ["tax"], legalStructure: "other" } });
    expect(companyAdmin({ ...makeCompanyAdmin(), socialLinks: [], trustChecks: "tax" })).toMatchObject({ ok: true, value: { socialLinks: {}, trustChecks: [] } });
  });
});

describe("writes", () => {
  useApiMock();

  it("answers the decoded data, or a plain-English error", async () => {
    apiMock.succeedsWith(makeStoredFile());
    await expect(apiWrite("/company/files", "POST", {}, storedFile)).resolves.toEqual({ ok: true, data: makeStoredFile() });

    apiMock.failsWith({ code: "last_owner", message: "Last owner." }, 422);
    await expect(apiWrite("/company/team/x", "DELETE", undefined, noContent)).resolves.toMatchObject({ ok: false, error: { message: expect.stringMatching(/at least one owner/) } });

    configured.mockReturnValue(false);
    await expect(apiWrite("/x", "POST", {}, noContent)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
  });

  it("keeps the API's message for codes it doesn't know", () => {
    expect(explain({ code: "weird", message: "Weird." }).message).toBe("Weird.");
  });

  it("checks reasons (rule S6)", () => {
    expect(reasonError("Fire at the factory.")).toBeNull();
    expect(reasonError(" ")).toMatch(/Write a reason/);
    expect(reasonError("", false)).toBeNull();
    expect(reasonError(undefined)).toMatch(/Write a reason/);
    expect(reasonError("x".repeat(501))).toMatch(/under 500/);
  });
});

describe("page, positional", () => {
  it("reads the offset and the previous page's cursor when the API sends them", () => {
    expect(page(application)({ data: [], nextCursor: "n", total: 60, prevCursor: "p", offset: 25 })).toEqual({
      ok: true,
      value: { data: [], nextCursor: "n", total: 60, prevCursor: "p", offset: 25 },
    });
    expect(page(application)({ data: [], nextCursor: null, total: 1, prevCursor: "", offset: -3 })).toMatchObject({ value: { prevCursor: null, offset: null } });
  });
});
