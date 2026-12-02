/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { cancelInvestment, previewPayout, runPayout, setAutoRenew } from "@/actions/investments/investments";
import { approveKycNow, fakeDeposit, generateSales, matureNow, payOutNow } from "@/actions/investments/test-controls";
import { useInvestmentActions } from "@/hooks/investments/useInvestments";
import { useTestControls } from "@/hooks/investments/useTestControls";
import { makeApiError, makeInvestment, makePayoutPreview } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/investments/investments", () => ({ previewPayout: jest.fn(), runPayout: jest.fn(), cancelInvestment: jest.fn(), setAutoRenew: jest.fn() }));
jest.mock("@/actions/investments/test-controls", () => ({ matureNow: jest.fn(), payOutNow: jest.fn(), fakeDeposit: jest.fn(), generateSales: jest.fn(), approveKycNow: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const stepUp = { ok: false as const, error: makeApiError({ code: "step_up_required", status: 403 }) };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useInvestmentActions", () => {
  it("previews, then pays out with a code, keeping one key through the code step", async () => {
    jest.mocked(previewPayout).mockResolvedValue(ok(makePayoutPreview()));
    jest.mocked(runPayout)
      .mockResolvedValueOnce(stepUp)
      .mockResolvedValue(ok(makeInvestment({ status: "paid_out", result: { payoutCents: 101950, profitCents: 2000, transactionFeeCents: 50, endUnitValue: 122.4, paidOutAt: "2026-12-02T10:00:00Z" } })));
    const { result } = renderHook(() => useInvestmentActions(makeInvestment()));
    act(() => result.current.payout.open());
    act(() => result.current.payout.setValue("reason", "No sales on 30 Nov."));
    expect(result.current.payout.ready).toBe(false);
    await act(() => result.current.payout.submit());
    expect(runPayout).not.toHaveBeenCalled();

    await act(() => result.current.payout.check());
    expect(result.current.payout.preview).toMatchObject({ payoutCents: 101950 });
    expect(result.current.payout.problem).toBeNull();
    expect(result.current.payout.ready).toBe(true);
    await act(() => result.current.payout.submit());
    expect(result.current.payout.askingCode).toBe(true);
    act(() => result.current.payout.setCode("123456"));
    await act(() => result.current.payout.submit());
    const mock = jest.mocked(runPayout);
    expect(mock).toHaveBeenCalledTimes(2);
    expect(mock.mock.calls[0][2]).toBe(mock.mock.calls[1][2]);
    expect(result.current.notice).toMatch(/^Paid out\. \$1,019\.50 is in the investor's Available/);

    act(() => result.current.payout.open());
    expect(result.current.notice).toBeNull();
  });

  it("won't confirm a preview that pays Low risk less than the amount in", async () => {
    jest.mocked(previewPayout).mockResolvedValue(ok(makePayoutPreview({ profitCents: -1500, transactionFeeCents: 0, payoutCents: 98500 })));
    jest.mocked(runPayout).mockResolvedValue(ok(makeInvestment({ status: "paid_out" })));
    const { result } = renderHook(() => useInvestmentActions(makeInvestment({ plan: "low_risk" })));
    act(() => result.current.payout.open());
    act(() => result.current.payout.setValue("reason", "x"));
    await act(() => result.current.payout.check());
    expect(result.current.payout.problem).toMatch(/Low risk never pays less/);
    expect(result.current.payout.ready).toBe(false);
    await act(() => result.current.payout.submit());
    expect(runPayout).not.toHaveBeenCalled();
  });

  it("says a payout without a result simply happened", async () => {
    jest.mocked(previewPayout).mockResolvedValue(ok(makePayoutPreview()));
    jest.mocked(runPayout).mockResolvedValue(ok(makeInvestment({ status: "paid_out" })));
    const { result } = renderHook(() => useInvestmentActions(makeInvestment()));
    act(() => result.current.payout.open());
    act(() => result.current.payout.setValue("reason", "x"));
    await act(() => result.current.payout.check());
    await act(() => result.current.payout.submit({ preventDefault: jest.fn() } as never));
    expect(result.current.notice).toBe("Paid out.");
  });

  it("cancels, and turns auto-renew off and on", async () => {
    jest.mocked(cancelInvestment).mockResolvedValue(ok(makeInvestment({ status: "cancelled" })));
    jest.mocked(setAutoRenew).mockResolvedValueOnce(ok(makeInvestment({ autoRenew: false }))).mockResolvedValueOnce(ok(makeInvestment({ autoRenew: true })));
    const { result } = renderHook(() => useInvestmentActions(makeInvestment({ status: "active", autoRenew: true })));
    act(() => result.current.cancel.open());
    act(() => result.current.cancel.setValue("reason", "Wrong product."));
    await act(() => result.current.cancel.submit());
    expect(cancelInvestment).toHaveBeenCalledWith("inv_8f2c", "Wrong product.");
    expect(result.current.notice).toMatch(/^Cancelled\. The whole \$1,000\.00/);

    act(() => result.current.renewal.open());
    expect(result.current.notice).toBeNull();
    act(() => result.current.renewal.setValue("reason", "Asked."));
    await act(() => result.current.renewal.submit());
    expect(setAutoRenew).toHaveBeenCalledWith("inv_8f2c", false, "Asked.");
    expect(result.current.notice).toMatch(/^Auto-renew is off/);
    act(() => result.current.renewal.open());
    act(() => result.current.renewal.setValue("reason", "Asked."));
    await act(() => result.current.renewal.submit());
    expect(result.current.notice).toBe("Auto-renew is on.");
  });
});

describe("useTestControls", () => {
  it("matures and approves an identity check, refreshing after", async () => {
    jest.mocked(matureNow).mockResolvedValueOnce(ok(null)).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Not found." }) });
    jest.mocked(approveKycNow).mockResolvedValue(ok(null));
    const { result } = renderHook(() => useTestControls({ kind: "investment", id: "inv_1" }));
    await act(() => result.current.matureNow());
    expect(matureNow).toHaveBeenCalledWith("inv_1");
    expect(result.current.notice).toMatch(/^Matured now/);
    expect(router.refresh).toHaveBeenCalled();
    await act(() => result.current.matureNow());
    expect(result.current.error).toBe("Not found.");
    expect(result.current.notice).toBeNull();
    await act(() => result.current.approveKyc());
    expect(result.current.notice).toMatch(/approved, without photos/);
    expect(result.current.error).toBeNull();
  });

  it("pays out now, makes a fake deposit and sales data", async () => {
    jest.mocked(payOutNow).mockResolvedValue(ok(null));
    jest.mocked(fakeDeposit).mockResolvedValue(ok(null));
    jest.mocked(generateSales).mockResolvedValue(ok(null));
    const { result } = renderHook(() => useTestControls({ kind: "investor", id: "inv_u_1" }));
    act(() => result.current.payOut.open());
    act(() => result.current.payOut.setValue("endUnitValue", "118"));
    await act(() => result.current.payOut.submit());
    expect(payOutNow).toHaveBeenCalledWith("inv_u_1", { endUnitValue: "118" });
    expect(result.current.notice).toMatch(/^Paid out now/);

    act(() => result.current.deposit.open());
    expect(result.current.notice).toBeNull();
    expect(result.current.depositAmount).toBeNull();
    act(() => result.current.deposit.setValue("amount", "1,000"));
    expect(result.current.depositAmount).toBe("$1,000.00");
    await act(() => result.current.deposit.submit());
    expect(fakeDeposit).toHaveBeenCalledWith("inv_u_1", { asset: "USDT", network: "TRC20", amount: "1,000" });
    expect(result.current.notice).toMatch(/^Fake deposit made/);

    act(() => result.current.sales.open());
    act(() => result.current.sales.setValue("averageRevenue", "500"));
    await act(() => result.current.sales.submit());
    expect(generateSales).toHaveBeenCalledWith("inv_u_1", { days: "90", averageRevenue: "500" });
    expect(result.current.notice).toMatch(/^Sample sales data/);
  });
});
