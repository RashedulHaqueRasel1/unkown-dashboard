import { isApiConfigured } from "@/lib/api/config";
import { getActAsSessions, getDevices, getInvestor, getInvestorActivity, getInvestors, getKycQueue, getKycReview, getNotes, getRejectReasons } from "@/lib/api/investor-data";
import { adjustment, device, investorAdmin, investorRow, kycQueueItem, kycReview } from "@/lib/api/schemas/investors";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeAuditEntry, makeDevice, makeInvestor, makeInvestorRow, makeKycQueueItem, makeKycReview, makeNote, makeRejectReason } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

describe("investor reads", () => {
  useApiMock();

  it("lists investors with the list query, and reads one", async () => {
    apiMock.succeedsWith({ data: [makeInvestorRow()], nextCursor: null, total: 1 });
    await expect(getInvestors({ status: "frozen", q: "amina", sort: "name", cursor: null, limit: 25 })).resolves.toMatchObject({ ok: true, data: { total: 1, data: [{ id: "inv_u_7a21" }] } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investors?status=frozen&q=amina&sort=name&limit=25" });
    apiMock.succeedsWith(makeInvestor());
    await expect(getInvestor("inv 1")).resolves.toMatchObject({ ok: true, data: { phone: "+880 1712 345678" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investors/inv%201" });
  });

  it("reads devices, notes, sessions and activity", async () => {
    apiMock.succeedsWith({ data: [makeDevice()], nextCursor: null });
    await expect(getDevices("inv_1")).resolves.toMatchObject({ ok: true, data: [{ id: "dev_1" }] });
    expect(apiMock.lastCall().endpoint).toBe("/admin/investors/inv_1/devices");
    apiMock.succeedsWith([makeNote()]);
    await expect(getNotes("inv_1")).resolves.toMatchObject({ ok: true, data: [{ id: "note_1" }] });
    apiMock.succeedsWith([{ sessionId: "act_3", investorId: "inv_1", admin: { kind: "admin", id: "stf_1", name: "Arif", onBehalfOf: null }, startedAt: "2026-12-01T15:00:00Z", endsAt: "2026-12-01T15:30:00Z" }]);
    await expect(getActAsSessions("inv_1")).resolves.toMatchObject({ ok: true, data: [{ sessionId: "act_3" }] });
    expect(apiMock.lastCall().endpoint).toBe("/admin/act-as?investorId=inv_1");
    apiMock.succeedsWith({ data: [makeAuditEntry()], nextCursor: "c2" });
    await expect(getInvestorActivity("inv_1", "c1")).resolves.toMatchObject({ ok: true, data: { nextCursor: "c2" } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/audit-log?entityType=investor&entityId=inv_1&cursor=c1");
    await getInvestorActivity("inv_1", null);
    expect(apiMock.lastCall().endpoint).toBe("/admin/audit-log?entityType=investor&entityId=inv_1");
  });

  it("reads the queue, a review and the reject reasons", async () => {
    apiMock.succeedsWith({ data: [makeKycQueueItem()], nextCursor: null, total: 4 });
    await expect(getKycQueue("pending", null)).resolves.toMatchObject({ ok: true, data: { total: 4 } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/kyc?status=pending");
    await getKycQueue("approved", "c1");
    expect(apiMock.lastCall().endpoint).toBe("/admin/kyc?status=approved&cursor=c1");
    apiMock.succeedsWith(makeKycReview());
    await expect(getKycReview("inv_1")).resolves.toMatchObject({ ok: true, data: { documentNumber: "A01234567" } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/kyc/inv_1");
    apiMock.succeedsWith([makeRejectReason()]);
    await expect(getRejectReasons()).resolves.toMatchObject({ ok: true, data: [{ code: "document_blurry" }] });
  });
});

describe("investor decoders", () => {
  it("fills in what the list can live without", () => {
    const { username, phoneMasked, emailMasked, country, lastSeenAt, currency, ...row } = makeInvestorRow();
    void [username, phoneMasked, emailMasked, country, lastSeenAt, currency];
    expect(investorRow(row)).toMatchObject({ ok: true, value: { username: null, phoneMasked: null, currency: "USD", lastSeenAt: null } });
    expect(investorRow({ ...row, status: "deleted" })).toMatchObject({ ok: false, path: "$.status" });
    expect(investorRow({ ...row, kycStatus: "new_state" })).toMatchObject({ ok: true, value: { kycStatus: "pending" } });
  });

  it("requires every wallet field, and defaults counts and flags", () => {
    const { counts, flags, ...i } = makeInvestor();
    void [counts, flags];
    expect(investorAdmin(i)).toMatchObject({ ok: true, value: { counts: { investments: 0 }, flags: [] } });
    expect(investorAdmin({ ...i, wallet: { ...i.wallet, availableCents: "650" } })).toMatchObject({ ok: false, path: "$.wallet.availableCents" });
    expect(investorAdmin({ ...i, flags: [{ code: "x", message: "Odd." }, { bad: true }] })).toMatchObject({ ok: true, value: { flags: [{ code: "x" }] } });
  });

  it("reads devices and queue items with optional fields", () => {
    expect(device({ id: "dev_2", lastActiveAt: "2026-11-22T14:28:00Z" })).toEqual({
      ok: true,
      value: { id: "dev_2", name: "Unknown device", location: null, lastActiveAt: "2026-11-22T14:28:00Z", current: false },
    });
    expect(kycQueueItem({ investorId: "inv_1", fullName: "A", submittedAt: "2026-11-30T16:00:00Z" })).toMatchObject({
      ok: true,
      value: { country: null, documentType: null, waitingHours: 0, flags: [] },
    });
  });

  it("reads a sparse review, reading unknown values safely", () => {
    expect(kycReview({ status: "pending" })).toMatchObject({
      ok: true,
      value: { personal: null, images: { documentFront: null, documentBack: null, selfie: null }, history: [], flags: [] },
    });
    expect(kycReview({ status: "rejected", rejection: { reason: "Blurry.", redoStep: "face" }, document: { type: "visa", uploadedAt: "2026-11-30T16:00:00Z" } })).toMatchObject({
      ok: true,
      value: { rejection: { redoStep: "document" }, document: { type: "passport" } },
    });
    expect(kycReview({ status: "pending", history: [{ status: "rejected", at: "2026-11-30T16:00:00Z" }, { nope: 1 }] })).toMatchObject({
      ok: true,
      value: { history: [{ status: "rejected", reason: null, by: null }] },
    });
  });

  it("reads an adjustment", () => {
    expect(adjustment({ id: "adj_7", investorId: "inv_1", amountCents: 500, transactionId: "txn_1", reason: "Bonus.", at: "2026-12-01T15:17:04Z" })).toMatchObject({ ok: true, value: { by: null } });
  });
});
