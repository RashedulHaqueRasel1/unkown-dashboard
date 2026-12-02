/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { updateFees } from "@/actions/settings/fees";
import { updateRules } from "@/actions/settings/rules";
import { useFeeChange, useRuleChange } from "@/hooks/settings/useFeesRules";
import { makeApiError, makeFees, makeRules } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/settings/fees", () => ({ updateFees: jest.fn() }));
jest.mock("@/actions/settings/rules", () => ({ updateRules: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const stepUp = { ok: false as const, error: makeApiError({ code: "step_up_required", status: 403 }) };
const NOW = Date.parse("2026-12-03T10:00:00Z");

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useFeeChange", () => {
  it("changes the fees with a code, saying when they start", async () => {
    const fees = makeFees();
    const scheduled = { transactionFeePercent: 3, withdrawalFeePercent: 2.5, effectiveFrom: "2026-12-04T00:00:00Z" };
    jest.mocked(updateFees).mockResolvedValueOnce(stepUp).mockResolvedValue(ok(makeFees({ scheduled })));
    const { result } = renderHook(() => useFeeChange(fees, NOW));
    act(() => result.current.form.open());
    expect(result.current.form.values).toMatchObject({ transactionFeePercent: "2.5", starts: "later", startDate: "2026-12-04" });
    act(() => result.current.form.setValue("transactionFeePercent", "3"));
    await act(() => result.current.form.submit());
    expect(result.current.form.askingCode).toBe(true);
    act(() => result.current.form.setCode("123456"));
    await act(() => result.current.form.submit());
    expect(updateFees).toHaveBeenLastCalledWith(expect.objectContaining({ transactionFeePercent: "3" }), fees.current);
    expect(result.current.notice).toMatch(/^New fees saved\. They start /);

    act(() => result.current.form.open());
    expect(result.current.notice).toBeNull();
    jest.mocked(updateFees).mockResolvedValue(ok(makeFees()));
    await act(() => result.current.form.submit());
    expect(result.current.notice).toBe("New fees saved. They apply from now.");
  });
});

describe("useRuleChange", () => {
  it("lists what changes and saves it", async () => {
    const rules = makeRules();
    jest.mocked(updateRules).mockResolvedValue(ok(makeRules({ cancelWindowMinutes: 30 })));
    const { result } = renderHook(() => useRuleChange(rules));
    act(() => result.current.form.open());
    expect(result.current.changes).toEqual([]);
    act(() => result.current.form.setValue("cancelWindowMinutes", "30"));
    expect(result.current.changes).toEqual([expect.objectContaining({ key: "cancelWindowMinutes", before: "15 minutes", after: "30 minutes" })]);
    await act(() => result.current.form.submit());
    expect(updateRules).toHaveBeenCalledWith(expect.objectContaining({ cancelWindowMinutes: "30" }));
    expect(result.current.notice).toMatch(/Rules saved/);
    act(() => result.current.form.open());
    expect(result.current.notice).toBeNull();
  });
});
