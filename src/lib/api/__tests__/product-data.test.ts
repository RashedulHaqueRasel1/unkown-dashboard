import { isApiConfigured } from "@/lib/api/config";
import { getAdminProducts, getAdminRequests, getCompanyProducts, getCompanyRequests, getProduct } from "@/lib/api/product-data";
import { campaignChange, changeRequest, listOf, productAdmin } from "@/lib/api/schemas/products";
import { emergency } from "@/lib/api/schemas/settings";
import { getEmergency } from "@/lib/api/settings-data";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeDraftProduct, makeEmergency, makeProduct, makeRequest } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));
const query = { status: "in_review", q: "tea", sort: null, cursor: null, limit: 25 };

describe("product reads", () => {
  useApiMock();

  it("lists every product for the admin, filtering on review or campaign", async () => {
    apiMock.succeedsWith({ data: [makeProduct()], nextCursor: null, total: 1 });
    await expect(getAdminProducts(query, "reviewStatus")).resolves.toMatchObject({ ok: true, data: { total: 1 } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/products?q=tea&limit=25&reviewStatus=in_review" });
    await getAdminProducts({ ...query, status: "paused", q: null }, "campaignStatus");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/products?limit=25&campaignStatus=paused" });
    await getAdminProducts({ ...query, status: null, q: null }, "campaignStatus");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/products?limit=25" });
  });

  it("reads the company's products as a list or a page, and one product as its company", async () => {
    apiMock.succeedsWith([makeDraftProduct()]);
    await expect(getCompanyProducts()).resolves.toMatchObject({ ok: true, data: [{ reviewStatus: "draft" }] });
    apiMock.succeedsWith({ data: [makeProduct()], nextCursor: null });
    await expect(getCompanyProducts()).resolves.toMatchObject({ ok: true, data: [{ id: "prd_1" }] });

    apiMock.succeedsWith(makeProduct());
    await getProduct("prd 1", "co_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd%201", actAsCompany: "co_1" });
    await getProduct("prd_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1" });
  });

  it("reads requests for the company and the admin", async () => {
    apiMock.succeedsWith([makeRequest()]);
    await expect(getCompanyRequests()).resolves.toMatchObject({ ok: true, data: [{ id: "req_5" }] });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/requests" });
    await getCompanyRequests("pending");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/requests?status=pending" });

    apiMock.succeedsWith({ data: [makeRequest()], nextCursor: null, total: 1 });
    await expect(getAdminRequests({ status: "pending", companyId: "co_1" })).resolves.toMatchObject({ ok: true, data: { total: 1 } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/requests?status=pending&companyId=co_1&limit=100" });
    await getAdminRequests({});
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/requests?limit=100" });
  });

  it("reads the emergency switches", async () => {
    apiMock.succeedsWith(makeEmergency());
    await expect(getEmergency()).resolves.toMatchObject({ ok: true, data: { pauseInvestments: false } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/emergency" });
  });
});

describe("product decoders", () => {
  it("decode a product, its draft proposal when the API leaves it out, and requests", () => {
    const withoutProposal: Record<string, unknown> = { ...makeProduct() };
    delete withoutProposal.proposedCampaign;
    expect(productAdmin(withoutProposal)).toMatchObject({ ok: true, value: { proposedCampaign: { targetCapCents: null, startsAt: null, endsAt: null } } });
    expect(productAdmin({ ...makeProduct(), campaign: { status: "nope" } })).toMatchObject({ ok: false, path: "$.campaign.status" });
    // A draft without a forecast: the API sends null.
    expect(productAdmin({ ...makeProduct(), forecast: null })).toMatchObject({ ok: true, value: { forecast: { minPercent: null, maxPercent: null } } });
    expect(changeRequest(makeRequest({ changes: { "limits.maxInvestmentCents": 800000 } }))).toMatchObject({ ok: true });
    expect(changeRequest({ ...makeRequest(), changes: [] })).toMatchObject({ ok: false, expected: "object", received: "array" });
    expect(changeRequest({ ...makeRequest(), current: null })).toMatchObject({ ok: false, received: "null" });
    expect(changeRequest({ ...makeRequest(), current: 3 })).toMatchObject({ ok: false, received: "number" });
    expect(listOf(changeRequest)({ data: "x" })).toMatchObject({ ok: false });
    expect(campaignChange(makeProduct())).toMatchObject({ ok: true, value: { kind: "applied" } });
    expect(emergency(makeEmergency({ changedBy: { kind: "admin", id: "stf_1", name: "Arif", onBehalfOf: null }, changedAt: "2026-12-01T00:00:00Z" }))).toMatchObject({ ok: true });
  });
});
