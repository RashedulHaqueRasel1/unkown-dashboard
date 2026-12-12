/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { findDepositByRef, matchDeposit, reverseDeposit } from "@/actions/money/deposits";
import { approveWithdrawal, approveWithdrawals, holdWithdrawal, rejectWithdrawal, releaseWithdrawalHold } from "@/actions/money/withdrawals";
import { updateNetwork } from "@/actions/settings/networks";
import { useDepositActions, useDepositLookup } from "@/hooks/money/useDeposits";
import { useWithdrawalBatch, useWithdrawalDecision } from "@/hooks/money/useWithdrawals";
import { useNetworkSetting } from "@/hooks/settings/useNetworks";
import { makeApiError, makeDeposit, makeNetworkSetting, makeWithdrawal } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/money/deposits", () => ({ matchDeposit: jest.fn(), reverseDeposit: jest.fn(), findDepositByRef: jest.fn() }));
jest.mock("@/actions/money/withdrawals", () => ({
  approveWithdrawal: jest.fn(),
  approveWithdrawals: jest.fn(),
  rejectWithdrawal: jest.fn(),
  holdWithdrawal: jest.fn(),
  releaseWithdrawalHold: jest.fn(),
}));
jest.mock("@/actions/settings/networks", () => ({ updateNetwork: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const stepUp = { ok: false as const, error: makeApiError({ code: "step_up_required", status: 403 }) };
const keyOf = (mock: jest.Mock, call: number, at: number) => mock.mock.calls[call][at];

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useDepositActions", () => {
  it("matches with a code, keeping one key through the code step", async () => {
    jest.mocked(matchDeposit).mockResolvedValueOnce(stepUp).mockResolvedValue(ok(makeDeposit()));
    const { result } = renderHook(() => useDepositActions({ match: { txHash: "0xab", asset: "USDT", network: "ERC20" } }));
    act(() => result.current.match.open());
    expect(result.current.match.values).toMatchObject({ txHash: "0xab", network: "ERC20", investorId: "" });
    act(() => result.current.match.setValue("investorId", "inv_1"));
    await act(() => result.current.match.submit());
    expect(result.current.match.askingCode).toBe(true);
    act(() => result.current.match.setCode("123456"));
    await act(() => result.current.match.submit());
    const mock = jest.mocked(matchDeposit);
    expect(keyOf(mock, 0, 1)).toBe(keyOf(mock, 1, 1));
    expect(result.current.notice).toBe("Credited $1,019.90 to Amina Rahman (DEP-10482). They're told as for any deposit.");

    act(() => result.current.match.open());
    expect(result.current.notice).toBeNull();
    await act(() => result.current.match.submit());
    expect(keyOf(mock, 2, 1)).not.toBe(keyOf(mock, 0, 1));
  });

  it("reverses a deposit, naming an unknown investor plainly", async () => {
    jest.mocked(reverseDeposit).mockResolvedValue(ok(makeDeposit({ adminStatus: "reversed" })));
    jest.mocked(matchDeposit).mockResolvedValue(ok(makeDeposit({ investor: null })));
    const { result } = renderHook(() => useDepositActions({ id: "dep_1" }));
    act(() => result.current.reverse.open());
    act(() => result.current.reverse.setValue("reason", "Credited twice."));
    await act(() => result.current.reverse.submit());
    expect(reverseDeposit).toHaveBeenCalledWith("dep_1", "Credited twice.", expect.any(String));
    expect(result.current.notice).toMatch(/^Reversed\. \$1,019\.90/);
    act(() => result.current.match.open());
    await act(() => result.current.match.submit());
    expect(result.current.notice).toMatch(/to the investor/);

    const bare = renderHook(() => useDepositActions());
    await act(() => bare.result.current.reverse.submit());
    expect(reverseDeposit).toHaveBeenLastCalledWith("", "", expect.any(String));
  });
});

describe("useWithdrawalDecision", () => {
  it("approves after the amount is typed again, then opens the next one", async () => {
    jest.mocked(approveWithdrawal).mockResolvedValueOnce(stepUp).mockResolvedValue(ok(makeWithdrawal({ reviewStatus: "approved" })));
    const { result } = renderHook(() => useWithdrawalDecision("wd_1", { amountCents: 101990, nextHref: "/withdrawals/wd_2" }));
    act(() => result.current.approve.open());
    act(() => result.current.approve.setValue("confirm", "1019"));
    await act(() => result.current.approve.submit());
    expect(approveWithdrawal).not.toHaveBeenCalled();
    expect(result.current.approve.fieldErrors.confirm).toBe("Type $1,019.90 to confirm.");

    act(() => result.current.approve.setValue("confirm", "1,019.90"));
    await act(() => result.current.approve.submit());
    act(() => result.current.approve.setCode("123456"));
    await act(() => result.current.approve.submit());
    const mock = jest.mocked(approveWithdrawal);
    expect(mock).toHaveBeenCalledTimes(2);
    expect(keyOf(mock, 0, 2)).toBe(keyOf(mock, 1, 2));
    expect(router.push).toHaveBeenCalledWith("/withdrawals/wd_2");
  });

  it("rejects and says so when there's no next one", async () => {
    jest.mocked(rejectWithdrawal).mockResolvedValue(ok(makeWithdrawal({ reviewStatus: "rejected" })));
    jest.mocked(approveWithdrawal).mockResolvedValue(ok(makeWithdrawal({ reviewStatus: "approved" })));
    const { result } = renderHook(() => useWithdrawalDecision("wd_1", { amountCents: 101990 }));
    act(() => result.current.reject.open());
    act(() => result.current.reject.setValue("reason", "We couldn't confirm the address."));
    await act(() => result.current.reject.submit());
    expect(rejectWithdrawal).toHaveBeenCalledWith("wd_1", "We couldn't confirm the address.", expect.any(String));
    expect(result.current.notice).toMatch(/^Rejected\. \$1,019\.90 is back/);
    act(() => result.current.approve.open());
    expect(result.current.notice).toBeNull();
    act(() => result.current.approve.setValue("confirm", "1019.90"));
    await act(() => result.current.approve.submit());
    expect(result.current.notice).toBe("Approved. Send $1,018.41 from the Wallet page.");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("holds with a note and takes off hold", async () => {
    jest.mocked(holdWithdrawal).mockResolvedValue(ok(makeWithdrawal({ reviewStatus: "on_hold" })));
    jest.mocked(releaseWithdrawalHold).mockResolvedValueOnce(ok(makeWithdrawal())).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "No." }) });
    const { result } = renderHook(() => useWithdrawalDecision("wd_1", { amountCents: 101990 }));
    act(() => result.current.hold.open());
    act(() => result.current.hold.setValue("note", "Calling them."));
    await act(() => result.current.hold.submit());
    expect(holdWithdrawal).toHaveBeenCalledWith("wd_1", "Calling them.");
    expect(result.current.notice).toMatch(/On hold/);
    await act(() => result.current.release());
    expect(result.current.notice).toMatch(/waiting for review again/);
    expect(router.refresh).toHaveBeenCalled();
    await act(() => result.current.release());
    expect(result.current.releaseError).toBe("No.");
    act(() => result.current.hold.open());
    expect(result.current.releaseError).toBeNull();
  });
});

describe("useWithdrawalBatch", () => {
  const eligible = [
    { id: "wd_1", amountCents: 5000 },
    { id: "wd_2", amountCents: 2500 },
  ];

  it("chooses, totals and approves with the total typed again", async () => {
    jest.mocked(approveWithdrawals).mockResolvedValue(
      ok([
        { id: "wd_1", ok: true, code: null },
        { id: "wd_2", ok: false, code: "investor_frozen" },
      ]),
    );
    const { result } = renderHook(() => useWithdrawalBatch(eligible));
    act(() => result.current.toggle("wd_1"));
    expect(result.current.isSelected("wd_1")).toBe(true);
    expect(result.current.totalCents).toBe(5000);
    expect(result.current.allChosen).toBe(false);
    act(() => result.current.toggleAll());
    expect(result.current.selected).toEqual(["wd_1", "wd_2"]);
    expect(result.current.allChosen).toBe(true);
    act(() => result.current.open());
    act(() => result.current.setValue("confirm", "75.00"));
    await act(() => result.current.submit());
    expect(approveWithdrawals).toHaveBeenCalledWith(["wd_1", "wd_2"], "", expect.any(String));
    expect(result.current.notice).toMatch(/^Approved 1 withdrawal\. Not approved: wd_2/);
    expect(result.current.selected).toEqual([]);
    act(() => result.current.toggle("wd_2"));
    expect(result.current.notice).toBeNull();
    act(() => result.current.toggle("wd_2"));
    expect(result.current.selected).toEqual([]);
    act(() => result.current.toggleAll());
    act(() => result.current.toggleAll());
    expect(result.current.selected).toEqual([]);
  });

  it("drops a chosen one that's no longer listed, and stops at 50", () => {
    const many = Array.from({ length: 52 }, (_, i) => ({ id: `wd_${i}`, amountCents: 100 }));
    let rows = many;
    const { result, rerender } = renderHook(() => useWithdrawalBatch(rows));
    act(() => result.current.toggleAll());
    expect(result.current.selected).toHaveLength(50);
    act(() => result.current.toggle("wd_51"));
    expect(result.current.isSelected("wd_51")).toBe(false);
    rows = many.slice(1);
    rerender();
    expect(result.current.selected).toHaveLength(49);
  });
});

describe("useNetworkSetting", () => {
  it("saves a change, and knows when it pauses the pair", async () => {
    const setting = makeNetworkSetting();
    jest.mocked(updateNetwork).mockResolvedValue(ok(makeNetworkSetting({ depositsOpen: false })));
    const { result } = renderHook(() => useNetworkSetting(setting));
    act(() => result.current.open());
    expect(result.current.closing).toBe(false);
    act(() => result.current.setValue("depositsOpen", false));
    expect(result.current.closing).toBe(true);
    act(() => result.current.setValue("reason", "Congested."));
    await act(() => result.current.submit());
    expect(updateNetwork).toHaveBeenCalledWith(setting, expect.objectContaining({ depositsOpen: false, reason: "Congested." }));
    expect(result.current.notice).toBe("Saved USDT on Tron (TRC-20). Investors see it now.");
    act(() => result.current.open());
    expect(result.current.notice).toBeNull();
    expect(result.current.values.depositsOpen).toBe(true);
  });
});

describe("useDepositLookup", () => {
  it("finds a deposit, shows why not, and clears", async () => {
    const found = { id: "dr_1", refCode: "482U1j3A62" } as never;
    jest.mocked(findDepositByRef).mockResolvedValueOnce(ok(found));
    const { result } = renderHook(() => useDepositLookup());
    act(() => result.current.setText("482U 1j3A 62"));
    await act(() => result.current.find({ preventDefault: () => undefined }));
    expect(findDepositByRef).toHaveBeenLastCalledWith("482U 1j3A 62");
    expect(result.current.found).toBe(found);
    expect(result.current.error).toBeNull();

    jest.mocked(findDepositByRef).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "validation_failed", fields: { ref: "8 to 12 letters." } }) });
    await act(() => result.current.find());
    expect(result.current.found).toBeNull();
    expect(result.current.error).toBe("8 to 12 letters.");

    jest.mocked(findDepositByRef).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "not_found", message: "No deposit has this reference code." }) });
    await act(() => result.current.find());
    expect(result.current.error).toBe("No deposit has this reference code.");

    act(() => result.current.clear());
    expect(result.current).toMatchObject({ text: "", found: null, error: null });
  });
});
