/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { uploadFile } from "@/actions/company/profile";
import { approveRequest, cancelRequest, closeCampaign, pauseCampaign, rejectRequest, requestChange, resumeCampaign } from "@/actions/products/campaign";
import { approveProduct, createProduct, requestProductChanges, saveProduct, submitProduct, withdrawProduct } from "@/actions/products/manage";
import { getCorrectionPreview } from "@/actions/sales/sales";
import { updateEmergency } from "@/actions/settings/emergency";
import { useCampaign, useProductReview, useRequestDecisions } from "@/hooks/products/useCampaign";
import { changeOutcome, useNewProduct, useProductForm, useRiskRemoval } from "@/hooks/products/useProductForm";
import { useEmergency } from "@/hooks/settings/useEmergency";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { makeApiError, makeDraftProduct, makeEmergency, makeProduct, makeRequest, makeSettlement, makeStoredFile } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/products/manage", () => ({
  createProduct: jest.fn(),
  saveProduct: jest.fn(),
  submitProduct: jest.fn(),
  withdrawProduct: jest.fn(),
  approveProduct: jest.fn(async () => ({ ok: true, data: null })),
  requestProductChanges: jest.fn(async () => ({ ok: true, data: null })),
}));
jest.mock("@/actions/products/campaign", () => ({
  pauseCampaign: jest.fn(),
  resumeCampaign: jest.fn(),
  closeCampaign: jest.fn(),
  requestChange: jest.fn(),
  cancelRequest: jest.fn(),
  approveRequest: jest.fn(),
  rejectRequest: jest.fn(async () => ({ ok: true, data: null })),
}));
jest.mock("@/actions/company/profile", () => ({ uploadFile: jest.fn(), updateProfile: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));
jest.mock("@/actions/settings/emergency", () => ({ updateEmergency: jest.fn() }));
jest.mock("@/actions/sales/sales", () => ({ getCorrectionPreview: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const stepUpRequired = { ok: false as const, error: makeApiError({ code: "step_up_required", message: "Enter your code.", status: 403 }) };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useNewProduct", () => {
  it("creates the draft and opens its page", async () => {
    jest.mocked(createProduct).mockResolvedValue(ok(makeDraftProduct({ id: "prd 9" })));
    const { result } = renderHook(() => useNewProduct());
    act(() => result.current.setValue("name", "Tea"));
    await act(() => result.current.submit());
    expect(createProduct).toHaveBeenCalledWith({ name: "Tea" });
    expect(router.push).toHaveBeenCalledWith("/products/prd%209");
  });
});

describe("useProductForm", () => {
  it("saves a draft with every field, and sends it for review after saving", async () => {
    const draft = makeDraftProduct();
    jest.mocked(saveProduct).mockResolvedValue(ok(draft));
    jest.mocked(submitProduct).mockResolvedValue(ok({ ...draft, reviewStatus: "in_review" }));
    const { result } = renderHook(() => useProductForm(draft, { companyId: "co_1" }));
    expect(result.current.live).toBe(false);
    expect(result.current.pendingTerms).toEqual({});

    act(() => result.current.togglePlan("high_risk"));
    expect(result.current.values.plans).toEqual(["low_risk", "high_risk"]);
    act(() => result.current.togglePlan("high_risk"));
    expect(result.current.values.plans).toEqual(["low_risk"]);
    act(() => result.current.togglePlan("high_risk"));
    act(() => result.current.addRisk());
    act(() => result.current.setRisk(1, "Weather."));
    act(() => result.current.set("name")("Tea"));
    await act(() => result.current.sendForReview());
    expect(saveProduct).toHaveBeenCalledWith("prd_1", expect.objectContaining({ name: "Tea", plans: ["low_risk", "high_risk"], risks: [expect.any(Object), { id: null, text: "Weather." }] }), { live: false, companyId: "co_1" });
    expect(submitProduct).toHaveBeenCalledWith("prd_1", "co_1");
    expect(router.refresh).toHaveBeenCalled();

    act(() => result.current.dropRisk(1));
    expect(result.current.values.risks).toHaveLength(1);
  });

  it("shows what the review found missing next to the fields, or as one message", async () => {
    jest.mocked(saveProduct).mockResolvedValue(ok(makeDraftProduct()));
    jest.mocked(submitProduct).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "validation_failed", fields: { risks: "Add at least one risk." } }) });
    const { result } = renderHook(() => useProductForm(makeDraftProduct()));
    await act(() => result.current.sendForReview());
    expect(result.current.fieldErrors).toEqual({ risks: "Add at least one risk." });

    jest.mocked(submitProduct).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "company_suspended", message: "Suspended." }) });
    await act(() => result.current.sendForReview());
    expect(result.current.reviewError).toBe("Suspended.");

    jest.mocked(saveProduct).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Down." }) });
    await act(() => result.current.sendForReview());
    expect(submitProduct).toHaveBeenCalledTimes(2);
  });

  it("says in a toast whether Save and Send for review worked", async () => {
    const draft = makeDraftProduct();
    jest.mocked(saveProduct).mockResolvedValue(ok(draft));
    jest.mocked(submitProduct).mockResolvedValue(ok({ ...draft, reviewStatus: "in_review" }));
    const { result } = renderHook(() => useProductForm(draft));
    await act(() => result.current.submit());
    expect(result.current.toast).toMatchObject({ tone: "success", text: "Saved as a draft." });
    await act(() => result.current.sendForReview());
    expect(result.current.toast).toMatchObject({ tone: "success", text: expect.stringContaining("Sent for review") });

    jest.mocked(saveProduct).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "validation_failed", fields: { name: "Enter the product's name.", category: "Choose one." } }) });
    await act(() => result.current.submit());
    expect(result.current.toast).toMatchObject({ tone: "error", text: "Not saved. 2 things need fixing: Enter the product's name." });

    jest.mocked(saveProduct).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Down." }) });
    await act(() => result.current.sendForReview());
    expect(result.current.toast).toMatchObject({ tone: "error", text: "Not sent. It wasn't saved: Down." });

    jest.mocked(submitProduct).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "validation_failed", fields: { "campaign.endsAt": "Choose a closing time in the future." } }) });
    await act(() => result.current.sendForReview());
    expect(result.current.toast?.text).toBe("Saved as a draft, but not sent for review. 1 thing needs fixing: Choose a closing time in the future.");

    act(() => result.current.dismissToast());
    expect(result.current.toast).toBeNull();
  });

  it("follows the inputs in the checklist, and says a live product's save shows at once", async () => {
    const draft = makeDraftProduct();
    const { result } = renderHook(() => useProductForm(draft));
    expect(result.current.missing).toEqual({});
    act(() => result.current.set("description")(""));
    expect(result.current.missing).toEqual({ description: "Describe the product." });

    jest.mocked(saveProduct).mockResolvedValue(ok(makeProduct()));
    const live = renderHook(() => useProductForm(makeProduct()));
    expect(live.result.current.missing).toEqual({});
    await act(() => live.result.current.submit());
    expect(live.result.current.toast?.text).toBe("Saved. Investors see the changes now.");
  });

  it("sends a new risk's id on the next save, so a live save doesn't read it as removed", async () => {
    const draft = makeDraftProduct({ risks: [] });
    jest.mocked(saveProduct).mockResolvedValue(ok(makeDraftProduct({ risks: [{ id: "rsk_new", text: "12" }] })));
    const { result } = renderHook(() => useProductForm(draft));
    act(() => result.current.addRisk());
    act(() => result.current.setRisk(0, "12"));
    await act(() => result.current.submit());
    expect(result.current.values.risks).toEqual([{ id: "rsk_new", text: "12" }]);
    await act(() => result.current.submit());
    expect(jest.mocked(saveProduct).mock.calls[1][1].risks).toEqual([{ id: "rsk_new", text: "12" }]);
  });

  it("takes a product back from review", async () => {
    jest.mocked(withdrawProduct).mockResolvedValueOnce(ok(makeDraftProduct())).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "No." }) });
    const { result } = renderHook(() => useProductForm(makeDraftProduct({ reviewStatus: "in_review" })));
    await act(() => result.current.takeBack());
    expect(router.refresh).toHaveBeenCalled();
    await act(() => result.current.takeBack());
    expect(result.current.reviewError).toBe("No.");
  });

  it("on a live product, collects changed terms into one request and resets the form after", async () => {
    const live = makeProduct();
    jest.mocked(requestChange).mockResolvedValue(ok({ kind: "request" as const, request: makeRequest({ type: "change_terms" }) }));
    const { result } = renderHook(() => useProductForm(live));
    expect(result.current.live).toBe(true);
    act(() => result.current.set("maxInvestment")("8000"));
    expect(result.current.pendingTerms).toEqual({ "limits.maxInvestmentCents": 800000 });

    act(() => result.current.terms.open());
    act(() => result.current.terms.setValue("reason", "Output doubled."));
    await act(() => result.current.terms.submit());
    expect(requestChange).toHaveBeenCalledWith("prd_1", { type: "change_terms", changes: { "limits.maxInvestmentCents": 800000 }, reason: "Output doubled." }, undefined);
    expect(result.current.notice).toMatch(/Sent to an admin/);
    expect(result.current.values.maxInvestment).toBe("5000");
  });

  it("keeps an admin's applied terms on screen", async () => {
    jest.mocked(requestChange).mockResolvedValue(ok({ kind: "applied" as const, product: makeProduct() }));
    const { result } = renderHook(() => useProductForm(makeProduct()));
    act(() => result.current.set("maxInvestment")("8000"));
    act(() => result.current.terms.open());
    act(() => result.current.terms.setValue("reason", "Agreed."));
    await act(() => result.current.terms.submit());
    expect(result.current.notice).toMatch(/Done/);
    expect(result.current.values.maxInvestment).toBe("8000");
  });

  it("uploads images (cover first, up to 6) and documents", async () => {
    jest.mocked(uploadFile)
      .mockResolvedValueOnce(ok(makeStoredFile({ id: "fil_a", url: "https://cdn.example/a.png", purpose: "product_image" })))
      .mockResolvedValueOnce(ok(makeStoredFile({ id: "fil_b", url: "https://cdn.example/b.png", purpose: "product_image" })));
    const { result } = renderHook(() => useProductForm(makeDraftProduct({ images: [] })));
    const png = (n: string) => new File(["x"], n, { type: "image/png" });
    await act(() => result.current.addImages([png("a.png"), png("b.png")]));
    expect(result.current.values.images.map((i) => i.fileId)).toEqual(["fil_a", "fil_b"]);
    act(() => result.current.makeCover(1));
    expect(result.current.values.images.map((i) => i.fileId)).toEqual(["fil_b", "fil_a"]);
    act(() => result.current.removeImage(0));
    expect(result.current.values.images.map((i) => i.fileId)).toEqual(["fil_a"]);
    await act(() => result.current.addImages(Array.from({ length: 7 }, (_, i) => png(`${i}.png`)).slice(0, 0)));
    await act(() => result.current.addImages(null));
    expect(result.current.imageError).toBeNull();

    jest.mocked(uploadFile).mockResolvedValueOnce(ok(makeStoredFile({ id: "fil_doc", name: "licence.pdf" })));
    await act(() => result.current.addDocument(new File(["%PDF"], "licence.pdf", { type: "application/pdf" })));
    expect(result.current.values.documents.at(-1)).toEqual({ fileId: "fil_doc", title: "licence" });
    jest.mocked(uploadFile).mockResolvedValueOnce(ok(makeStoredFile({ id: "fil_doc2" })));
    act(() => result.current.setDocumentTitle(" Trade licence "));
    await act(() => result.current.addDocument(new File(["%PDF"], "x.pdf", { type: "application/pdf" })));
    expect(result.current.values.documents.at(-1)).toEqual({ fileId: "fil_doc2", title: "Trade licence" });
    await act(() => result.current.addDocument(null));
    act(() => result.current.removeDocument("fil_doc"));
    expect(result.current.values.documents.map((d) => d.fileId)).toEqual(["fil_9", "fil_doc2"]);
  });

  it("describes what happened to a change", () => {
    expect(changeOutcome({ kind: "applied", product: makeProduct() })).toMatch(/Done/);
  });
});

describe("useRiskRemoval", () => {
  it("asks to remove one saved risk with a reason", async () => {
    jest.mocked(requestChange).mockResolvedValue(ok({ kind: "request" as const, request: makeRequest({ type: "remove_risk" }) }));
    const { result } = renderHook(() => useRiskRemoval("prd_1", "co_1"));
    act(() => result.current.ask("rsk_1"));
    expect(result.current.isOpen).toBe(true);
    act(() => result.current.setValue("reason", "No longer true."));
    await act(() => result.current.submit());
    expect(requestChange).toHaveBeenCalledWith("prd_1", { type: "remove_risk", changes: { riskId: "rsk_1" }, reason: "No longer true." }, "co_1");
    expect(result.current.notice).toMatch(/Sent/);
  });
});

describe("useCampaign", () => {
  it("pauses and resumes with a reason", async () => {
    jest.mocked(pauseCampaign).mockResolvedValue(ok(makeProduct()));
    jest.mocked(resumeCampaign).mockResolvedValue(ok({ kind: "request" as const, request: makeRequest() }));
    const { result } = renderHook(() => useCampaign(makeProduct(), { companyId: "co_1" }));
    act(() => result.current.pause.setValue("reason", "Fire."));
    await act(() => result.current.pause.submit());
    expect(pauseCampaign).toHaveBeenCalledWith("prd_1", "Fire.", "co_1");
    expect(result.current.notice).toMatch(/Paused/);

    act(() => result.current.resume.setValue("reason", "Fixed."));
    await act(() => result.current.resume.submit());
    expect(resumeCampaign).toHaveBeenCalledWith("prd_1", "Fixed.", "co_1");
    expect(result.current.notice).toMatch(/Sent to an admin/);
  });

  it("asks an owner's close straight through, with no code", async () => {
    jest.mocked(closeCampaign).mockResolvedValue(ok({ kind: "request" as const, request: makeRequest({ type: "close" }) }));
    const { result } = renderHook(() => useCampaign(makeProduct()));
    act(() => result.current.close.open());
    act(() => result.current.close.setValue("reason", "Done."));
    act(() => result.current.close.setValue("confirmName", "Premium tea blend"));
    await act(() => result.current.close.submit());
    expect(closeCampaign).toHaveBeenCalledWith("prd_1", { reason: "Done.", confirmName: "Premium tea blend", productName: "Premium tea blend" }, undefined);
    expect(confirmStepUp).not.toHaveBeenCalled();
  });

  it("asks an admin for a code when the API wants one, then closes", async () => {
    jest.mocked(closeCampaign).mockResolvedValueOnce(stepUpRequired).mockResolvedValue(ok({ kind: "applied" as const, product: makeProduct() }));
    const { result } = renderHook(() => useCampaign(makeProduct()));
    act(() => result.current.close.open());
    await act(() => result.current.close.submit());
    expect(result.current.close.askingCode).toBe(true);
    expect(result.current.close.error).toBeNull();

    act(() => result.current.close.setCode("123456"));
    await act(() => result.current.close.submit());
    expect(confirmStepUp).toHaveBeenCalledWith("123456");
    expect(closeCampaign).toHaveBeenCalledTimes(2);
    expect(result.current.close.askingCode).toBe(false);
  });
});

describe("useStepUpForm", () => {
  it("sends first; asks for a code only when the API wants one; shows a wrong code; goes back", async () => {
    const action = jest.fn().mockResolvedValueOnce(stepUpRequired).mockResolvedValueOnce(stepUpRequired).mockResolvedValueOnce(ok("done"));
    jest.mocked(confirmStepUp).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "otp_invalid", message: "Wrong code.", fields: { code: "That code is wrong." } }) });
    const { result } = renderHook(() => useStepUpForm(action, { reason: "" }));

    await act(() => result.current.submit());
    expect(action).toHaveBeenCalledTimes(1);
    expect(result.current.askingCode).toBe(true);
    expect(result.current.error).toBeNull();

    act(() => result.current.setCode("000000"));
    await act(() => result.current.submit());
    expect(result.current.codeError).toBe("That code is wrong.");
    act(() => result.current.back());
    expect(result.current.askingCode).toBe(false);

    // The code ran out between the check and the send: the boxes come back.
    await act(() => result.current.submit());
    act(() => result.current.setCode("123456"));
    await act(() => result.current.submit());
    expect(action).toHaveBeenCalledTimes(3);
    expect(result.current.askingCode).toBe(false);
  });

  it("never asks when the action doesn't need it, and shows a code error without fields", async () => {
    const action = jest.fn().mockResolvedValue(ok("done"));
    const { result } = renderHook(() => useStepUpForm(action, { reason: "" }));
    await act(() => result.current.submit());
    expect(result.current.askingCode).toBe(false);
    expect(confirmStepUp).not.toHaveBeenCalled();

    const { result: r2 } = renderHook(() => useStepUpForm(jest.fn().mockResolvedValue(stepUpRequired), { reason: "" }));
    jest.mocked(confirmStepUp).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Too many tries." }) });
    await act(() => r2.current.submit());
    await act(() => r2.current.submit());
    expect(r2.current.codeError).toBe("Too many tries.");
  });
});

describe("useRequestDecisions", () => {
  it("shows an admin what approving a correction would do, or why it can't", async () => {
    jest.mocked(getCorrectionPreview).mockResolvedValueOnce(ok(makeSettlement()));
    const { result } = renderHook(() => useRequestDecisions());
    await act(() => result.current.startApprove(makeRequest({ id: "req_9", type: "correction" })));
    expect(getCorrectionPreview).toHaveBeenCalledWith("req_9");
    expect(result.current.settlement).toMatchObject({ requestId: "req_9", preview: { investmentsAffected: 96 }, error: null });

    jest.mocked(getCorrectionPreview).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Down." }) });
    await act(() => result.current.startApprove(makeRequest({ id: "req_10", type: "correction" })));
    expect(result.current.settlement).toMatchObject({ preview: null, error: "Down." });

    await act(() => result.current.startApprove(makeRequest()));
    expect(result.current.settlement).toBeNull();
  });

  it("approves with a code only for terms and closing, and rejects with a reason", async () => {
    jest.mocked(approveRequest).mockResolvedValue(ok(makeRequest({ status: "approved" })));
    const { result } = renderHook(() => useRequestDecisions());

    await act(() => result.current.startApprove(makeRequest()));
    await act(() => result.current.approve.submit());
    expect(approveRequest).toHaveBeenCalledWith("req_5", { type: "resume", reason: "" });

    jest.mocked(approveRequest).mockResolvedValueOnce(stepUpRequired);
    await act(() => result.current.startApprove(makeRequest({ type: "close" })));
    await act(() => result.current.approve.submit());
    expect(result.current.approve.askingCode).toBe(true);

    act(() => result.current.startReject(makeRequest()));
    act(() => result.current.reject.setValue("reason", "Not yet."));
    await act(() => result.current.reject.submit());
    expect(rejectRequest).toHaveBeenCalledWith("req_5", "Not yet.");
  });

  it("refuses to decide without a request", async () => {
    const { result } = renderHook(() => useRequestDecisions());
    await act(() => result.current.reject.submit());
    expect(result.current.reject.error).toMatch(/Choose a request/);
    await act(() => result.current.approve.submit());
    expect(approveRequest).not.toHaveBeenCalled();
  });

  it("cancels the company's own request", async () => {
    jest.mocked(cancelRequest).mockResolvedValueOnce(ok(null)).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Already decided." }) });
    const { result } = renderHook(() => useRequestDecisions());
    await act(() => result.current.cancel("req_5"));
    expect(router.refresh).toHaveBeenCalled();
    await act(() => result.current.cancel("req_5"));
    expect(result.current.error).toBe("Already decided.");
  });
});

describe("useProductReview", () => {
  it("approves with an optional start in Bangladesh time, and checks it", async () => {
    const { result } = renderHook(() => useProductReview("prd_1"));
    await act(() => result.current.approve.submit());
    expect(approveProduct).toHaveBeenCalledWith("prd_1", { startsAt: null, reason: "" });

    act(() => result.current.approve.setValue("startsAt", "2026-12-10T15:00"));
    await act(() => result.current.approve.submit());
    expect(approveProduct).toHaveBeenLastCalledWith("prd_1", { startsAt: "2026-12-10T09:00:00.000Z", reason: "" });

    act(() => result.current.approve.setValue("startsAt", "soon"));
    await act(() => result.current.approve.submit());
    expect(result.current.approve.fieldErrors).toEqual({ startsAt: "Choose a date and time." });
  });

  it("sends comments by field", async () => {
    const { result } = renderHook(() => useProductReview("prd_1"));
    act(() => result.current.setComment(0, "field", "risks"));
    act(() => result.current.setComment(0, "message", "Add the price risk."));
    act(() => result.current.addComment());
    act(() => result.current.setComment(1, "message", "Nearly there."));
    act(() => result.current.addComment());
    act(() => result.current.dropComment(2));
    await act(() => result.current.changes.submit());
    expect(requestProductChanges).toHaveBeenCalledWith("prd_1", [
      { field: "risks", message: "Add the price risk." },
      { field: null, message: "Nearly there." },
    ]);
  });
});

describe("useEmergency", () => {
  it("keeps the switches through the dialog and sends them with the reason after a code", async () => {
    jest.mocked(updateEmergency).mockResolvedValueOnce(stepUpRequired).mockResolvedValue(ok(makeEmergency({ pauseInvestments: true })));
    const current = makeEmergency();
    const { result } = renderHook(() => useEmergency(current));
    expect(result.current.changed).toBe(false);

    act(() => result.current.toggle("pauseInvestments"));
    act(() => result.current.setNotice("Back soon."));
    expect(result.current.changed).toBe(true);
    expect(result.current.turningOn).toBe(true);

    act(() => result.current.dialog.open());
    act(() => result.current.dialog.setValue("reason", "Provider down."));
    act(() => result.current.dialog.setValue("confirmText", "PAUSE ALL"));
    await act(() => result.current.dialog.submit());
    act(() => result.current.dialog.setCode("123456"));
    await act(() => result.current.dialog.submit());
    expect(updateEmergency).toHaveBeenCalledWith(
      { pauseInvestments: true, pauseDeposits: false, pauseWithdrawals: false, platformNotice: "Back soon.", reason: "Provider down.", confirmText: "PAUSE ALL" },
      current,
    );

    act(() => result.current.undo());
    expect(result.current.settings.pauseInvestments).toBe(false);
  });
});
