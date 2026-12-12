/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { saveProduct } from "@/actions/products/manage";
import { recordRoundMoney } from "@/actions/products/round";
import { useProductForm } from "@/hooks/products/useProductForm";
import { useRoundMoney } from "@/hooks/products/useRound";
import { ROUND_MONEY } from "@/lib/products/round";
import { makeApiError, makeDraftProduct, makeRoundProduct } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/products/round", () => ({ recordRoundMoney: jest.fn() }));
jest.mock("@/actions/products/manage", () => ({ saveProduct: jest.fn(), createProduct: jest.fn(), submitProduct: jest.fn(), withdrawProduct: jest.fn() }));
jest.mock("@/actions/products/campaign", () => ({ requestChange: jest.fn() }));
jest.mock("@/actions/company/profile", () => ({ uploadFile: jest.fn(), updateProfile: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const NOW = Date.parse("2026-12-20T10:00:00Z");

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useRoundMoney", () => {
  it("records money sent after a code, then starts a new attempt", async () => {
    const stepUp = { ok: false as const, error: makeApiError({ code: "step_up_required", status: 403 }) };
    jest.mocked(recordRoundMoney).mockResolvedValueOnce(stepUp).mockResolvedValue(ok(makeRoundProduct()));
    const { result } = renderHook(() => useRoundMoney("prd_1", "release", NOW));
    act(() => result.current.open());
    expect(result.current.values.receivedOn).toBe("2026-12-20");
    act(() => result.current.setValue("amount", "30,000"));
    await act(() => result.current.submit());
    expect(result.current.askingCode).toBe(true);
    act(() => result.current.setCode("123456"));
    await act(() => result.current.submit());
    const calls = jest.mocked(recordRoundMoney).mock.calls;
    expect(calls).toHaveLength(2);
    // The same key through the code step, so the money is recorded once.
    expect(calls[0][3]).toBe(calls[1][3]);
    expect(calls[1]).toEqual(["prd_1", "release", expect.objectContaining({ amount: "30,000" }), expect.any(String), NOW]);
    expect(result.current.notice).toBe(ROUND_MONEY.release.done);
    act(() => result.current.open());
    expect(result.current.notice).toBeNull();
  });
});

describe("useProductForm with a round", () => {
  it("is always a round; opens slots and sets their results", () => {
    const { result } = renderHook(() => useProductForm(makeDraftProduct()));
    expect(result.current.values.fundingModel).toBe("round");
    act(() => result.current.setRoundPlan("high_risk"));
    act(() => result.current.toggleSlot(8));
    act(() => result.current.toggleSlot(4));
    act(() => result.current.setSlotRate(4, "5"));
    act(() => result.current.setSlotRate(8, "-20"));
    act(() => result.current.setSlotRate(8, "-25454"));
    expect(result.current.values.slotRates["8"]).toBe("-20");
    expect(result.current.values.slotHours).toEqual([4, 8]);
    expect(result.current.roundPreview.slots).toEqual([
      { slotHours: 4, percent: 5, exampleCents: 105000, minX: null, maxX: null },
      { slotHours: 8, percent: -20, exampleCents: 80000, minX: null, maxX: null },
    ]);
    act(() => result.current.toggleSlot(8));
    expect(result.current.values.slotHours).toEqual([4]);
    expect(saveProduct).not.toHaveBeenCalled();
  });

  it("shows a Low risk round's sums", () => {
    const { result } = renderHook(() => useProductForm(makeRoundProduct()));
    expect(result.current.roundPreview).toMatchObject({ totalCents: 5000000, repayCents: 3195000, exampleCents: 106500 });
  });
});
