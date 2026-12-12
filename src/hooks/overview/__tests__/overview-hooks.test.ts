/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { recordExpense } from "@/actions/overview/overview";
import { useChartHover, useSeriesToggle } from "@/hooks/overview/useChart";
import { useExpense } from "@/hooks/overview/useExpense";
import { COUNT_MS, useCountUp, useNow } from "@/hooks/overview/useTicker";
import { makeLedgerEntry } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/overview/overview", () => ({ recordExpense: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: jest.fn(), push: jest.fn(), replace: jest.fn() }) }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const START = Date.parse("2026-12-10T15:30:00Z");
let reduced = false;

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", { configurable: true, value: () => ({ matches: reduced }) });
});
beforeEach(() => {
  jest.clearAllMocks();
  reduced = false;
});
afterEach(() => jest.useRealTimers());

describe("useNow", () => {
  it("starts at the server's time and ticks while the tab shows", () => {
    jest.useFakeTimers({ now: START + 5000 });
    const { result, unmount } = renderHook(() => useNow(START));
    expect(result.current).toBe(START);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(START + 6000);
    unmount();
  });
});

describe("useCountUp", () => {
  it("counts up from zero, then from the last value, and says which way it moved", () => {
    jest.useFakeTimers();
    let v = 1000;
    const { result, rerender } = renderHook(() => useCountUp(v));
    expect(result.current.shown).toBe(0);
    act(() => {
      jest.advanceTimersByTime(COUNT_MS + 100);
    });
    expect(result.current).toEqual({ shown: 1000, rising: null });
    v = 400;
    rerender();
    act(() => {
      jest.advanceTimersByTime(COUNT_MS + 100);
    });
    expect(result.current).toEqual({ shown: 400, rising: false });
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(result.current.rising).toBeNull();
    v = 900;
    rerender();
    act(() => {
      jest.advanceTimersByTime(COUNT_MS + 100);
    });
    expect(result.current).toEqual({ shown: 900, rising: true });
  });

  it("jumps straight there with reduced motion", () => {
    reduced = true;
    const { result } = renderHook(() => useCountUp(750));
    expect(result.current.shown).toBe(750);
  });
});

describe("chart state", () => {
  it("follows the pointer", () => {
    const { result } = renderHook(() => useChartHover());
    act(() => result.current.show(3));
    expect(result.current.index).toBe(3);
    act(() => result.current.hide());
    expect(result.current.index).toBeNull();
  });

  it("hides and shows lines, never the last one", () => {
    const keys = ["a", "b"] as const;
    const { result } = renderHook(() => useSeriesToggle(keys));
    act(() => result.current.toggle("a"));
    expect(result.current.shown).toEqual(["b"]);
    expect(result.current.isShown("a")).toBe(false);
    act(() => result.current.toggle("b"));
    expect(result.current.shown).toEqual(["b"]);
    act(() => result.current.toggle("a"));
    expect(result.current.shown).toEqual(["a", "b"]);
  });
});

describe("useExpense", () => {
  it("asks for the code, keeps one key through it, and says what was recorded", async () => {
    jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 300_000).toISOString() }));
    jest.mocked(recordExpense)
      .mockResolvedValueOnce({ ok: false, error: { code: "step_up_required", message: "Enter your code.", status: 403 } })
      .mockResolvedValue(ok(makeLedgerEntry({ type: "expense", amountCents: 25000 })));
    const { result } = renderHook(() => useExpense(START));
    act(() => result.current.form.open());
    act(() => {
      result.current.form.setValue("amount", "250");
      result.current.form.setValue("reason", "Hosting");
    });
    await act(() => result.current.form.submit());
    expect(result.current.form.askingCode).toBe(true);
    act(() => result.current.form.setCode("123456"));
    await act(() => result.current.form.submit());
    const calls = jest.mocked(recordExpense).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0][1]).toBe(calls[1][1]);
    expect(calls[1][0]).toMatchObject({ amount: "250", category: "servers", spentOn: "2026-12-10" });
    expect(result.current.notice).toBe("Recorded an expense of $250.00. It's in the ledger and can be reversed from Treasury.");
    act(() => result.current.dismiss());
    expect(result.current.notice).toBeNull();
  });
});
