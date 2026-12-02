import {
  addNote,
  adjustBalance,
  closeInvestor,
  editInvestor,
  endActAsSession,
  resetInvestorTwoFactor,
  sendPasswordReset,
  setInvestorFrozen,
  signOutDevice,
  startActingAsInvestor,
} from "@/actions/investors/investors";
import { approveKyc, rejectKyc, revokeKyc } from "@/actions/investors/kyc";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeActAsLink, makeInvestor, makeKycReview, makeNote } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const notFound = { ok: false, error: { code: "not_found" } };

describe("investor actions", () => {
  useApiMock();

  it("edits only the changed fields, with a reason", async () => {
    apiMock.succeedsWith(makeInvestor());
    await expect(editInvestor("inv 1", { email: "new@gmail.com" }, " Asked by phone. ")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investors/inv%201", method: "PATCH", data: { email: "new@gmail.com", reason: "Asked by phone." } });
    await expect(editInvestor("inv_1", {}, "x")).resolves.toMatchObject({ error: { message: "Nothing has changed yet." } });
    await expect(editInvestor("inv_1", { email: "bad" }, "")).resolves.toMatchObject({ error: { fields: { email: expect.any(String), reason: expect.any(String) } } });
    await expect(editInvestor("", { email: "a@b.co" }, "x")).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(1);
  });

  it("explains an email another investor uses", async () => {
    apiMock.failsWith({ code: "in_use" }, 409);
    await expect(editInvestor("inv_1", { email: "taken@gmail.com" }, "Asked.")).resolves.toMatchObject({ error: { message: expect.stringMatching(/Another investor/) } });
  });

  it("puts on hold, takes off hold, closes and resets two-step, each with a reason and a code", async () => {
    apiMock.succeedsWith(makeInvestor({ status: "frozen" }));
    await setInvestorFrozen("inv_1", true, " Fraud check. ");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investors/inv_1/freeze", method: "POST", data: { reason: "Fraud check." }, stepUpToken: "stp_1" });
    await setInvestorFrozen("inv_1", false, "Cleared.");
    expect(apiMock.lastCall().endpoint).toBe("/admin/investors/inv_1/unfreeze");
    await closeInvestor("inv_1", "Asked to leave.");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/investors/inv_1/close", stepUpToken: "stp_1" });
    apiMock.succeedsWith(undefined, 204);
    await expect(resetInvestorTwoFactor("inv_1", "Lost phone.")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall().endpoint).toBe("/admin/investors/inv_1/reset-2fa");

    const calls = apiMock.callCount();
    await expect(setInvestorFrozen("inv_1", true, " ")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(closeInvestor("", "x")).resolves.toMatchObject(notFound);
    await expect(closeInvestor("inv_1", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(resetInvestorTwoFactor("", "x")).resolves.toMatchObject(notFound);
    await expect(resetInvestorTwoFactor("inv_1", "")).resolves.toMatchObject({ error: { code: "validation_failed" } });
    await expect(setInvestorFrozen("", true, "x")).resolves.toMatchObject(notFound);
    expect(apiMock.callCount()).toBe(calls);
  });

  it("explains an account that isn't empty", async () => {
    apiMock.failsWith({ code: "not_empty" }, 409);
    await expect(closeInvestor("inv_1", "Leaving.")).resolves.toMatchObject({ error: { message: expect.stringMatching(/still has money/) } });
  });

  it("sends a password reset and signs out a device, a gone one counting as done", async () => {
    apiMock.succeedsWith(undefined, 204);
    await expect(sendPasswordReset("inv_1")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investors/inv_1/send-password-reset", method: "POST", data: {} });
    await signOutDevice("inv_1", "dev 1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investors/inv_1/devices/dev%201", method: "DELETE", data: undefined });
    apiMock.failsWith({ code: "not_found" }, 404);
    await expect(signOutDevice("inv_1", "dev_1")).resolves.toEqual({ ok: true, data: null });
    apiMock.failsWith({ code: "current_device" }, 409);
    await expect(signOutDevice("inv_1", "dev_1")).resolves.toMatchObject({ ok: false, error: { code: "current_device" } });
    await expect(signOutDevice("inv_1", "")).resolves.toMatchObject(notFound);
    await expect(sendPasswordReset("")).resolves.toMatchObject(notFound);
  });

  it("adds a note", async () => {
    apiMock.succeedsWith(makeNote());
    await expect(addNote("inv_1", " Called. ")).resolves.toMatchObject({ ok: true, data: { id: "note_1" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investors/inv_1/notes", method: "POST", data: { body: "Called." } });
    await expect(addNote("inv_1", "")).resolves.toMatchObject({ error: { fields: { body: expect.any(String) } } });
    await expect(addNote("", "x")).resolves.toMatchObject(notFound);
  });

  it("adjusts Available with a code and one key per attempt", async () => {
    apiMock.succeedsWith({ id: "adj_7", investorId: "inv_1", amountCents: -2000, transactionId: "txn_77", reason: "Duplicate bonus.", by: null, at: "2026-12-01T15:17:04Z" });
    await expect(adjustBalance("inv_1", { amount: "-20.00", confirmAmount: "-20", reason: " Duplicate bonus. " }, 65000, "key_1")).resolves.toMatchObject({ ok: true, data: { amountCents: -2000 } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/investors/inv_1/adjustments",
      method: "POST",
      data: { amountCents: -2000, confirmAmountCents: -2000, reason: "Duplicate bonus." },
      stepUpToken: "stp_1",
      idempotencyKey: "key_1",
    });
    await expect(adjustBalance("inv_1", { amount: "-900", confirmAmount: "-900", reason: "" }, 65000, "k")).resolves.toMatchObject({
      error: { fields: { amountCents: expect.any(String), reason: expect.any(String) } },
    });
    await expect(adjustBalance("", { amount: "1", confirmAmount: "1", reason: "x" }, 0, "k")).resolves.toMatchObject(notFound);
    apiMock.failsWith({ code: "balance_below_zero" }, 422);
    await expect(adjustBalance("inv_1", { amount: "-1", confirmAmount: "-1", reason: "x" }, 100, "k")).resolves.toMatchObject({ error: { message: expect.stringMatching(/below zero/) } });
  });

  it("starts and ends acting as the investor", async () => {
    apiMock.succeedsWith(makeActAsLink());
    await expect(startActingAsInvestor("inv_1", " Help with a withdrawal. ")).resolves.toMatchObject({ ok: true, data: { sessionId: "act_3", othersActing: [] } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investors/inv_1/act-as", method: "POST", data: { reason: "Help with a withdrawal." }, stepUpToken: "stp_1" });
    await expect(startActingAsInvestor("inv_1", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(startActingAsInvestor("", "x")).resolves.toMatchObject(notFound);

    apiMock.succeedsWith(undefined, 204);
    await expect(endActAsSession("act_3")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/act-as/act_3", method: "DELETE", data: undefined });
    apiMock.failsWith({ code: "not_found" }, 404);
    await expect(endActAsSession("act_3")).resolves.toEqual({ ok: true, data: null });
    apiMock.failsWith({ code: "forbidden" }, 403);
    await expect(endActAsSession("act_3")).resolves.toMatchObject({ ok: false });
    await expect(endActAsSession("")).resolves.toMatchObject(notFound);
  });
});

describe("identity-check actions", () => {
  useApiMock();

  it("approves, with an optional note", async () => {
    apiMock.succeedsWith(makeKycReview({ status: "approved" }));
    await expect(approveKyc("inv_1", "")).resolves.toMatchObject({ ok: true, data: { status: "approved" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/kyc/inv_1/approve", method: "POST", data: {} });
    await approveKyc("inv_1", " Clear photos. ");
    expect(apiMock.lastCall().data).toEqual({ reason: "Clear photos." });
    await expect(approveKyc("inv_1", "x".repeat(501))).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(approveKyc("", "")).resolves.toMatchObject(notFound);
  });

  it("rejects with a listed reason or the admin's own", async () => {
    apiMock.succeedsWith(makeKycReview({ status: "rejected", rejection: { reason: "The photo of your ID is blurry.", redoStep: "document" } }));
    await rejectKyc("inv_1", { reasonCode: "document_blurry", reason: "", redoStep: "" });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/kyc/inv_1/reject", method: "POST", data: { reasonCode: "document_blurry", reason: null, redoStep: null } });
    await rejectKyc("inv_1", { reasonCode: "custom", reason: "Your selfie is dark.", redoStep: "selfie" });
    expect(apiMock.lastCall().data).toEqual({ reasonCode: null, reason: "Your selfie is dark.", redoStep: "selfie" });
    await expect(rejectKyc("inv_1", { reasonCode: "", reason: "", redoStep: "" })).resolves.toMatchObject({ error: { fields: { reasonCode: expect.any(String) } } });
    await expect(rejectKyc("", { reasonCode: "x", reason: "", redoStep: "" })).resolves.toMatchObject(notFound);
  });

  it("explains a check that isn't waiting", async () => {
    apiMock.failsWith({ code: "kyc_not_pending" }, 409);
    await expect(approveKyc("inv_1", "")).resolves.toMatchObject({ error: { message: expect.stringMatching(/isn't waiting/) } });
  });

  it("revokes with a reason and a code", async () => {
    apiMock.succeedsWith(makeKycReview({ status: "rejected" }));
    await revokeKyc("inv_1", " Fake passport. ");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/kyc/inv_1/revoke", method: "POST", data: { reason: "Fake passport." }, stepUpToken: "stp_1" });
    await expect(revokeKyc("inv_1", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(revokeKyc("", "x")).resolves.toMatchObject(notFound);
  });
});
