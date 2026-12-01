/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { useStepUp } from "@/hooks/auth/useStepUp";
import { makeApiError } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const T0 = Date.parse("2026-12-01T15:17:00Z");

describe("useStepUp", () => {
  it("needs a code until one is confirmed, then for 5 minutes less a margin", async () => {
    let now = T0;
    jest.mocked(confirmStepUp).mockResolvedValue({ ok: true, data: { expiresAt: "2026-12-01T15:22:00Z" } });
    const { result } = renderHook(() => useStepUp(() => now));
    expect(result.current.needsCode()).toBe(true);

    await act(() => result.current.verify("118204"));
    expect(confirmStepUp).toHaveBeenCalledWith("118204");
    expect(result.current.needsCode()).toBe(false);

    now = Date.parse("2026-12-01T15:21:50Z");
    expect(result.current.needsCode()).toBe(true);
  });

  it("stays in need of a code after a wrong one, and after forget", async () => {
    const { result } = renderHook(() => useStepUp(() => T0));
    jest.mocked(confirmStepUp).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "invalid_code" }) });
    await act(() => result.current.verify("000000"));
    expect(result.current.needsCode()).toBe(true);

    jest.mocked(confirmStepUp).mockResolvedValueOnce({ ok: true, data: { expiresAt: "2026-12-01T15:22:00Z" } });
    await act(() => result.current.verify("118204"));
    act(() => result.current.forget());
    expect(result.current.needsCode()).toBe(true);
  });
});
