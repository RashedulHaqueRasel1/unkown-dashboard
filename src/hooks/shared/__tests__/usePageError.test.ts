/** @jest-environment jsdom */
import { QUIET_RETRY_GAP_MS, usePageError } from "@/hooks/shared/usePageError";
import { act, renderHook } from "@/test/render-hook";

const flight = new TypeError("Cannot read properties of null (reading 'enqueueModel')");

describe("usePageError", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    jest.useRealTimers();
  });

  it("retries quietly first, and reloads only if it fails again right after", () => {
    jest.useFakeTimers().setSystemTime(1_000_000);
    const reload = jest.fn();
    const retry = jest.fn();
    const first = renderHook(() => usePageError(flight, retry, reload));
    expect(first.result.current.recovering).toBe(true);
    expect(retry).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();

    jest.setSystemTime(1_000_000 + QUIET_RETRY_GAP_MS - 1);
    renderHook(() => usePageError(flight, retry, reload));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);

    // Much later: a fresh quiet retry again
    jest.setSystemTime(1_000_000 + 5 * QUIET_RETRY_GAP_MS);
    renderHook(() => usePageError(flight, retry, reload));
    expect(retry).toHaveBeenCalledTimes(2);
  });

  it("reloads when storage is off", () => {
    const reload = jest.fn();
    const retry = jest.fn();
    const get = jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    renderHook(() => usePageError(flight, retry, reload));
    expect(retry).not.toHaveBeenCalled();
    get.mockRestore();
  });

  it("offers Try again for anything else", () => {
    const reload = jest.fn();
    const retry = jest.fn();
    const { result } = renderHook(() => usePageError(new Error("boom"), retry, reload));
    expect(result.current.recovering).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    act(() => result.current.retry());
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
