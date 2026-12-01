/** @jest-environment jsdom */
import type { FormEvent } from "react";
import { useCodeEntry } from "@/hooks/shared/useCodeEntry";
import { act, renderHook } from "@/test/render-hook";

describe("useCodeEntry", () => {
  it("sends once all six digits are in", () => {
    const onSubmit = jest.fn();
    const { result } = renderHook(() => useCodeEntry(onSubmit, false));
    act(() => result.current.change("12345"));
    expect(onSubmit).not.toHaveBeenCalled();
    act(() => result.current.change("123456"));
    expect(onSubmit).toHaveBeenCalledWith("123456");
  });

  it("doesn't send while busy, but the button still can", () => {
    const onSubmit = jest.fn();
    const { result } = renderHook(() => useCodeEntry(onSubmit, true));
    act(() => result.current.change("123456"));
    expect(onSubmit).not.toHaveBeenCalled();
    const e = { preventDefault: jest.fn() } as unknown as FormEvent;
    act(() => result.current.submit(e));
    expect(e.preventDefault).toHaveBeenCalled();
    expect(onSubmit).toHaveBeenCalledWith("123456");
  });

  it("says the code is incomplete on submit", () => {
    const onSubmit = jest.fn();
    const { result } = renderHook(() => useCodeEntry(onSubmit, false));
    act(() => result.current.change("12"));
    act(() => result.current.submit());
    expect(result.current.missing).toBe(true);
    act(() => result.current.change("123"));
    expect(result.current.missing).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("clears the boxes and focuses the first one on a new error", () => {
    const box = document.createElement("input");
    box.id = "code";
    document.body.appendChild(box);
    let error: string | null = null;
    const { result, rerender } = renderHook(() => useCodeEntry(jest.fn(), true, error, "code", true));
    expect(document.activeElement).toBe(box);

    act(() => result.current.change("123456"));
    box.blur();
    error = "Wrong code.";
    rerender();
    expect(result.current.code).toBe("");
    expect(document.activeElement).toBe(box);
    box.remove();
  });
});
