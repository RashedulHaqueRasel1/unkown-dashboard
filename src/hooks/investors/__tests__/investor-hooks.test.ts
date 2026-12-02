/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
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
import { useActAsSessions, useAdjustBalance, useDevices, useInvestorAdmin, useNotes } from "@/hooks/investors/useInvestor";
import { useKycDecision } from "@/hooks/investors/useKyc";
import { makeActAsLink, makeApiError, makeInvestor, makeKycReview, makeNote, makeRejectReason } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/investors/investors", () => ({
  editInvestor: jest.fn(),
  setInvestorFrozen: jest.fn(),
  closeInvestor: jest.fn(),
  resetInvestorTwoFactor: jest.fn(),
  sendPasswordReset: jest.fn(),
  signOutDevice: jest.fn(),
  addNote: jest.fn(),
  adjustBalance: jest.fn(),
  startActingAsInvestor: jest.fn(),
  endActAsSession: jest.fn(),
}));
jest.mock("@/actions/investors/kyc", () => ({ approveKyc: jest.fn(), rejectKyc: jest.fn(), revokeKyc: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const stepUp = { ok: false as const, error: makeApiError({ code: "step_up_required", status: 403 }) };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useInvestorAdmin", () => {
  it("edits only what changed, then says so", async () => {
    jest.mocked(editInvestor).mockResolvedValue(ok(makeInvestor()));
    const { result } = renderHook(() => useInvestorAdmin(makeInvestor()));
    act(() => result.current.edit.open());
    expect(result.current.edit.values.email).toBe("amina@gmail.com");
    act(() => result.current.edit.setValue("phone", "+880 1812 000000"));
    act(() => result.current.edit.setValue("reason", "Asked by phone."));
    await act(() => result.current.edit.submit());
    expect(editInvestor).toHaveBeenCalledWith("inv_u_7a21", { phone: "+880 1812 000000" }, "Asked by phone.");
    expect(result.current.notice).toMatch(/Saved/);
    act(() => result.current.close.open());
    expect(result.current.notice).toBeNull();
  });

  it("puts on hold after a code, and takes off hold", async () => {
    jest.mocked(setInvestorFrozen).mockResolvedValueOnce(stepUp).mockResolvedValue(ok(makeInvestor({ status: "frozen" })));
    const { result } = renderHook(() => useInvestorAdmin(makeInvestor()));
    act(() => result.current.freeze.open());
    act(() => result.current.freeze.setValue("reason", "Fraud check."));
    await act(() => result.current.freeze.submit());
    expect(result.current.freeze.askingCode).toBe(true);
    act(() => result.current.freeze.setCode?.("123456"));
    await act(() => result.current.freeze.submit());
    expect(setInvestorFrozen).toHaveBeenLastCalledWith("inv_u_7a21", true, "Fraud check.");
    expect(result.current.notice).toMatch(/On hold/);

    const frozen = renderHook(() => useInvestorAdmin(makeInvestor({ status: "frozen" })));
    act(() => frozen.result.current.freeze.open());
    act(() => frozen.result.current.freeze.setValue("reason", "Cleared."));
    await act(() => frozen.result.current.freeze.submit());
    expect(setInvestorFrozen).toHaveBeenLastCalledWith("inv_u_7a21", false, "Cleared.");
    expect(frozen.result.current.notice).toMatch(/off hold/);
  });

  it("closes, resets two-step and sends a password reset", async () => {
    jest.mocked(closeInvestor).mockResolvedValue(ok(makeInvestor({ status: "closed" })));
    jest.mocked(resetInvestorTwoFactor).mockResolvedValue(ok(null));
    jest.mocked(sendPasswordReset).mockResolvedValueOnce(ok(null)).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Down." }) });
    const { result } = renderHook(() => useInvestorAdmin(makeInvestor()));
    act(() => result.current.close.open());
    act(() => result.current.close.setValue("reason", "Leaving."));
    await act(() => result.current.close.submit());
    expect(result.current.notice).toMatch(/closed/);
    act(() => result.current.resetTwoFactor.open());
    act(() => result.current.resetTwoFactor.setValue("reason", "Lost phone."));
    await act(() => result.current.resetTwoFactor.submit());
    expect(resetInvestorTwoFactor).toHaveBeenCalledWith("inv_u_7a21", "Lost phone.");
    expect(result.current.notice).toMatch(/signed out everywhere/);
    await act(() => result.current.passwordReset());
    expect(result.current.notice).toMatch(/reset code/);
    await act(() => result.current.passwordReset());
    expect(result.current.resetError).toBe("Down.");
  });

  it("gets a one-time act-as link and keeps it until used", async () => {
    jest.mocked(startActingAsInvestor).mockResolvedValue(ok(makeActAsLink({ othersActing: [{ name: "Nabila", since: "2026-12-01T15:00:00Z" }] })));
    const { result } = renderHook(() => useInvestorAdmin(makeInvestor()));
    act(() => result.current.actAs.open());
    act(() => result.current.actAs.setValue("reason", "Help with a withdrawal."));
    await act(() => result.current.actAs.submit());
    expect(startActingAsInvestor).toHaveBeenCalledWith("inv_u_7a21", "Help with a withdrawal.");
    expect(result.current.link?.othersActing).toHaveLength(1);
    act(() => result.current.dismissLink());
    expect(result.current.link).toBeNull();
    expect(router.refresh).toHaveBeenCalled();
  });
});

describe("useAdjustBalance", () => {
  it("adjusts with a new key per attempt", async () => {
    jest.mocked(adjustBalance).mockResolvedValue(ok({ id: "adj_7", investorId: "inv_1", amountCents: -2000, transactionId: "txn_1", reason: "x", by: null, at: "2026-12-01T15:17:04Z" }));
    const { result } = renderHook(() => useAdjustBalance("inv_1", 65000));
    act(() => result.current.open());
    act(() => result.current.setValue("amount", "-20"));
    act(() => result.current.setValue("confirmAmount", "-20"));
    act(() => result.current.setValue("reason", "Duplicate bonus."));
    await act(() => result.current.submit());
    const firstKey = jest.mocked(adjustBalance).mock.calls[0][3];
    expect(adjustBalance).toHaveBeenCalledWith("inv_1", { amount: "-20", confirmAmount: "-20", reason: "Duplicate bonus." }, 65000, expect.any(String));
    expect(result.current.notice).toMatch(/−\$20\.00/);
    act(() => result.current.open());
    expect(result.current.notice).toBeNull();
    await act(() => result.current.submit());
    expect(jest.mocked(adjustBalance).mock.calls[1][3]).not.toBe(firstKey);
  });
});

describe("devices, sessions and notes", () => {
  it("signs out a device and reports failures", async () => {
    jest.mocked(signOutDevice).mockResolvedValueOnce(ok(null)).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "No." }) });
    const { result } = renderHook(() => useDevices("inv_1"));
    await act(() => result.current.signOut("dev_1", "Chrome on Windows"));
    expect(result.current.done).toBe("Signed out of Chrome on Windows.");
    expect(router.refresh).toHaveBeenCalled();
    await act(() => result.current.signOut("dev_1", "Chrome on Windows"));
    expect(result.current.error).toBe("No.");
    expect(result.current.busy).toBeNull();
  });

  it("ends an act-as session", async () => {
    jest.mocked(endActAsSession).mockResolvedValueOnce(ok(null)).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "No." }) });
    const { result } = renderHook(() => useActAsSessions());
    await act(() => result.current.end("act_3"));
    expect(router.refresh).toHaveBeenCalled();
    await act(() => result.current.end("act_3"));
    expect(result.current.error).toBe("No.");
  });

  it("adds a note and clears the box", async () => {
    jest.mocked(addNote).mockResolvedValueOnce(ok(makeNote())).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "validation_failed", fields: { body: "Write the note." } }) });
    const { result } = renderHook(() => useNotes("inv_1"));
    act(() => result.current.setValue("body", "Called."));
    await act(() => result.current.submit());
    expect(addNote).toHaveBeenCalledWith("inv_1", "Called.");
    expect(result.current.values.body).toBe("");
    await act(() => result.current.submit());
    expect(result.current.fieldErrors.body).toBe("Write the note.");
  });
});

describe("useKycDecision", () => {
  const reasons = [makeRejectReason()];

  it("approves and moves on to the next check", async () => {
    jest.mocked(approveKyc).mockResolvedValue(ok(makeKycReview({ status: "approved" })));
    const { result } = renderHook(() => useKycDecision("inv_1", { reasons, nextHref: "/identity-checks/inv_2" }));
    act(() => result.current.approve.open());
    await act(() => result.current.approve.submit());
    expect(approveKyc).toHaveBeenCalledWith("inv_1", "");
    expect(router.push).toHaveBeenCalledWith("/identity-checks/inv_2");
  });

  it("rejects with a listed reason or the admin's own words", async () => {
    jest.mocked(rejectKyc).mockResolvedValue(ok(makeKycReview({ status: "rejected" })));
    const { result } = renderHook(() => useKycDecision("inv_1", { reasons }));
    act(() => result.current.reject.open());
    act(() => result.current.reject.chooseReason("custom"));
    expect(result.current.reject.custom).toBe(true);
    act(() => result.current.reject.setValue("redoStep", "selfie"));
    act(() => result.current.reject.chooseReason("document_blurry"));
    expect(result.current.reject.chosen?.redoStep).toBe("document");
    expect(result.current.reject.values.redoStep).toBe("");
    await act(() => result.current.reject.submit());
    expect(rejectKyc).toHaveBeenCalledWith("inv_1", { reasonCode: "document_blurry", reason: "", redoStep: "" });
    expect(result.current.notice).toMatch(/Rejected/);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("revokes an approval with a code", async () => {
    jest.mocked(revokeKyc).mockResolvedValueOnce(stepUp).mockResolvedValue(ok(makeKycReview({ status: "rejected" })));
    const { result } = renderHook(() => useKycDecision("inv_1", { reasons }));
    act(() => result.current.revoke.open());
    act(() => result.current.revoke.setValue("reason", "Fake passport."));
    await act(() => result.current.revoke.submit());
    act(() => result.current.revoke.setCode("123456"));
    await act(() => result.current.revoke.submit());
    expect(revokeKyc).toHaveBeenCalledTimes(2);
    expect(result.current.notice).toMatch(/on hold/);
    act(() => result.current.approve.open());
    expect(result.current.notice).toBeNull();
  });
});
