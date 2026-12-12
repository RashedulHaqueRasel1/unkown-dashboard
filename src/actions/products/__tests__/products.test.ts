import {
  approveRequest,
  cancelRequest,
  closeCampaign,
  pauseCampaign,
  rejectRequest,
  requestChange,
  resumeCampaign,
} from "@/actions/products/campaign";
import { approveProduct, createProduct, requestProductChanges, saveProduct, submitProduct, withdrawProduct } from "@/actions/products/manage";
import { updateEmergency } from "@/actions/settings/emergency";
import { readStepUpToken } from "@/lib/api/cookies";
import { productToInput } from "@/lib/products/form";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeDraftProduct, makeEmergency, makeProduct, makeRequest } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const notFound = { ok: false, error: { code: "not_found" } };

describe("product actions", () => {
  useApiMock();

  it("creates a draft from a trimmed name", async () => {
    await expect(createProduct({ name: " " })).resolves.toMatchObject({ error: { fields: { name: expect.any(String) } } });
    await expect(createProduct({ name: "x".repeat(121) })).resolves.toMatchObject({ error: { fields: { name: expect.stringMatching(/120/) } } });
    apiMock.succeedsWith(makeDraftProduct(), 201);
    await expect(createProduct({ name: " Premium tea blend " })).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products", method: "POST", data: { name: "Premium tea blend" } });
  });

  it("saves every field while a draft, only the live ones once approved, as the company when asked", async () => {
    const input = productToInput(makeProduct());
    apiMock.succeedsWith(makeDraftProduct());
    await saveProduct("prd_1", input, { live: false });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/company/products/prd_1", method: "PATCH", data: { name: "Premium tea blend", limits: expect.any(Object) } });

    apiMock.succeedsWith(makeProduct());
    await saveProduct("prd_1", input, { live: true, companyId: "co_1" });
    expect(Object.keys(apiMock.lastCall().data as object).sort()).toEqual(["description", "documents", "imageFileIds", "metrics", "risks"]);
    expect(apiMock.lastCall()).toMatchObject({ actAsCompany: "co_1" });
  });

  it("checks the form before saving", async () => {
    await expect(saveProduct("prd_1", { ...productToInput(makeProduct()), name: "" }, { live: false })).resolves.toMatchObject({ error: { fields: { name: expect.any(String) } } });
    await expect(saveProduct("", productToInput(makeProduct()), { live: false })).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(0);
  });

  it("explains a terms change on a live product", async () => {
    apiMock.failsWith({ code: "needs_request", fields: undefined }, 409);
    await expect(saveProduct("prd_1", productToInput(makeProduct()), { live: true })).resolves.toMatchObject({ error: { message: expect.stringMatching(/Ask an admin/) } });
  });

  it("submits, and takes back from review", async () => {
    apiMock.succeedsWith(makeDraftProduct({ reviewStatus: "in_review" }));
    await submitProduct("prd_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/submit", method: "POST", data: undefined });
    apiMock.succeedsWith(makeDraftProduct());
    await withdrawProduct("prd_1", "co_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1", method: "PATCH", data: { reviewStatus: "draft" }, actAsCompany: "co_1" });
    await expect(submitProduct("")).resolves.toMatchObject(notFound);
    await expect(withdrawProduct("")).resolves.toMatchObject(notFound);
  });

  it("approves with an optional start and note", async () => {
    apiMock.succeedsWith(makeProduct({ campaign: null }));
    await approveProduct("prd_1", { startsAt: null, reason: " " });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/products/prd_1/approve", method: "POST", data: {} });
    await approveProduct("prd_1", { startsAt: "2026-12-10T09:00:00.000Z", reason: " Looks good. " });
    expect(apiMock.lastCall().data).toEqual({ startsAt: "2026-12-10T09:00:00.000Z", reason: "Looks good." });
    await expect(approveProduct("prd_1", { startsAt: null, reason: "x".repeat(501) })).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(approveProduct("", { startsAt: null, reason: "" })).resolves.toMatchObject(notFound);
  });

  it("asks for changes with a message on each comment", async () => {
    await expect(requestProductChanges("prd_1", [])).resolves.toMatchObject({ error: { fields: { comments: expect.any(String) } } });
    await expect(requestProductChanges("prd_1", [{ field: "risks", message: " " }])).resolves.toMatchObject({ error: { fields: { comments: expect.any(String) } } });
    await expect(requestProductChanges("prd_1", [{ field: null, message: "x".repeat(1001) }])).resolves.toMatchObject({ error: { fields: { comments: expect.stringMatching(/1,000/) } } });
    await expect(requestProductChanges("", [{ field: null, message: "Fix it." }])).resolves.toMatchObject(notFound);
    await expect(requestProductChanges("prd_1", "nope" as never)).resolves.toMatchObject({ ok: false });

    apiMock.succeedsWith(makeDraftProduct({ reviewStatus: "changes_requested" }));
    await requestProductChanges("prd_1", [{ field: "risks", message: " Add the price risk. " }, { field: "", message: "Nearly there." }]);
    expect(apiMock.lastCall().data).toEqual({ comments: [{ field: "risks", message: "Add the price risk." }, { field: null, message: "Nearly there." }] });
  });
});

describe("campaign actions", () => {
  useApiMock();

  it("pauses at once with a reason", async () => {
    await expect(pauseCampaign("prd_1", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(pauseCampaign("", "Fire.")).resolves.toMatchObject(notFound);
    apiMock.succeedsWith(makeProduct());
    await pauseCampaign("prd_1", " Fire at the factory. ", "co_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/campaign/pause", method: "POST", data: { reason: "Fire at the factory." }, actAsCompany: "co_1" });
  });

  it("resumes: a request for an owner, the product for an admin", async () => {
    apiMock.succeedsWith(makeRequest(), 202);
    await expect(resumeCampaign("prd_1", "Fixed.")).resolves.toMatchObject({ ok: true, data: { kind: "request", request: { id: "req_5" } } });
    apiMock.succeedsWith(makeProduct());
    await expect(resumeCampaign("prd_1", "Fixed.")).resolves.toMatchObject({ ok: true, data: { kind: "applied", product: { id: "prd_1" } } });
    apiMock.succeedsWith({ nonsense: true });
    await expect(resumeCampaign("prd_1", "Fixed.")).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
    await expect(resumeCampaign("", "Fixed.")).resolves.toMatchObject(notFound);
    await expect(resumeCampaign("prd_1", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
  });

  it("closes with the name typed exactly and a fresh code", async () => {
    await expect(closeCampaign("prd_1", { reason: "", confirmName: "Tea", productName: "Premium tea blend" })).resolves.toMatchObject({
      error: { fields: { reason: expect.any(String), confirmName: "Type Premium tea blend exactly to confirm." } },
    });
    await expect(closeCampaign("", { reason: "Done.", confirmName: "x", productName: "x" })).resolves.toMatchObject(notFound);
    apiMock.succeedsWith(makeProduct());
    await closeCampaign("prd_1", { reason: " Done. ", confirmName: " Premium tea blend ", productName: "Premium tea blend" });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/company/products/prd_1/campaign/close",
      method: "POST",
      data: { reason: "Done.", confirmName: "Premium tea blend" },
      stepUpToken: "stp_1",
    });
  });

  it("sends without a code when none is saved, so the API can ask for one", async () => {
    jest.mocked(readStepUpToken).mockResolvedValueOnce(undefined);
    apiMock.failsWith({ code: "step_up_required" }, 403);
    await expect(closeCampaign("prd_1", { reason: "Done.", confirmName: "T", productName: "T" })).resolves.toMatchObject({ error: { code: "step_up_required", message: expect.stringMatching(/authenticator/) } });
    expect(apiMock.lastCall()).not.toHaveProperty("stepUpToken");
  });

  it("asks to change terms or remove a risk", async () => {
    await expect(requestChange("prd_1", { type: "resume" as never, changes: { a: 1 }, reason: "x" })).resolves.toMatchObject({ error: { fields: { type: expect.any(String) } } });
    await expect(requestChange("prd_1", { type: "change_terms", changes: {}, reason: "x" })).resolves.toMatchObject({ error: { fields: { changes: expect.any(String) } } });
    await expect(requestChange("prd_1", { type: "change_terms", changes: null as never, reason: "x" })).resolves.toMatchObject({ error: { fields: { changes: expect.any(String) } } });
    await expect(requestChange("prd_1", { type: "remove_risk", changes: { riskId: "rsk_1" }, reason: "" })).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(requestChange("", { type: "remove_risk", changes: { riskId: "rsk_1" }, reason: "x" })).resolves.toMatchObject(notFound);

    apiMock.succeedsWith(makeRequest({ type: "change_terms" }), 202);
    await requestChange("prd_1", { type: "change_terms", changes: { "campaign.endsAt": "2026-12-20T13:00:00Z" }, reason: " Output doubled. " });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/company/products/prd_1/requests",
      method: "POST",
      data: { type: "change_terms", changes: { "campaign.endsAt": "2026-12-20T13:00:00Z" }, reason: "Output doubled." },
    });
  });

  it("cancels, approves and rejects requests", async () => {
    apiMock.succeedsWith(null, 204);
    await expect(cancelRequest("req_5")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/company/requests/req_5", method: "DELETE" });
    await expect(cancelRequest("")).resolves.toMatchObject(notFound);

    apiMock.succeedsWith(makeRequest({ status: "approved" }));
    await approveRequest("req_5", { type: "resume", reason: " " });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/requests/req_5/approve", method: "POST", data: {} });
    await approveRequest("req_5", { type: "close", reason: " Agreed. " });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/requests/req_5/approve", method: "POST", data: { reason: "Agreed." }, stepUpToken: "stp_1" });
    await expect(approveRequest("req_5", { type: "resume", reason: "x".repeat(501) })).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(approveRequest("", { type: "resume", reason: "" })).resolves.toMatchObject(notFound);

    apiMock.succeedsWith(makeRequest({ status: "rejected" }));
    await rejectRequest("req_5", " Not yet. ");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/requests/req_5/reject", method: "POST", data: { reason: "Not yet." } });
    await expect(rejectRequest("req_5", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(rejectRequest("", "x")).resolves.toMatchObject(notFound);
  });
});

describe("emergency switches", () => {
  useApiMock();
  const off = { pauseInvestments: false, pauseDeposits: false, pauseWithdrawals: false };

  it("asks for a reason, a short notice, and PAUSE ALL when turning one on", async () => {
    await expect(updateEmergency({ ...off, pauseInvestments: true, platformNotice: "x".repeat(141), reason: "", confirmText: "pause" }, off)).resolves.toMatchObject({
      error: { fields: { reason: expect.any(String), platformNotice: expect.stringMatching(/140/), confirmText: "Type PAUSE ALL to confirm." } },
    });
    expect(apiMock.callCount()).toBe(0);
  });

  it("turns a switch on with the confirmation and a fresh code", async () => {
    apiMock.succeedsWith(makeEmergency({ pauseInvestments: true }));
    await updateEmergency({ ...off, pauseInvestments: true, platformNotice: " Paused for maintenance. ", reason: " Provider down. ", confirmText: " PAUSE ALL " }, off);
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/emergency",
      method: "PUT",
      data: { pauseInvestments: true, pauseDeposits: false, pauseWithdrawals: false, platformNotice: "Paused for maintenance.", reason: "Provider down.", confirmText: "PAUSE ALL" },
      stepUpToken: "stp_1",
    });
  });

  it("turns everything off without the confirmation", async () => {
    apiMock.succeedsWith(makeEmergency());
    await updateEmergency({ ...off, platformNotice: "", reason: "Fixed.", confirmText: "" }, { ...off, pauseDeposits: true });
    expect(apiMock.lastCall().data).toEqual({ ...off, platformNotice: null, reason: "Fixed." });
  });
});
