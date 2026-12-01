/** @jest-environment jsdom */
import type { FormEvent } from "react";
import { useDialogForm, useForm } from "@/hooks/shared/useForm";
import { makeApiError } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";
import type { ActionResult } from "@/types/shared";

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

type V = { name: string };
const event = () => ({ preventDefault: jest.fn() }) as unknown as FormEvent;

beforeEach(() => router.refresh.mockReset());

describe("useForm", () => {
  it("sends the current values, keeps the answer and refreshes the screen", async () => {
    const action = jest.fn(async (v: V): Promise<ActionResult<string>> => ({ ok: true, data: `saved ${v.name}` }));
    const onSuccess = jest.fn();
    const { result } = renderHook(() => useForm(action, { name: "" }, { onSuccess }));

    act(() => result.current.setValue("name", "Tea"));
    const e = event();
    await act(() => result.current.submit(e));
    expect(e.preventDefault).toHaveBeenCalled();
    expect(action).toHaveBeenCalledWith({ name: "Tea" });
    expect(result.current.saved).toBe("saved Tea");
    expect(onSuccess).toHaveBeenCalledWith("saved Tea");
    expect(router.refresh).toHaveBeenCalled();

    act(() => result.current.setValue("name", "Coffee"));
    expect(result.current.saved).toBeNull();
  });

  it("shows field errors under fields, or one error on top", async () => {
    const action = jest
      .fn<Promise<ActionResult<string>>, [V]>()
      .mockResolvedValueOnce({ ok: false, error: makeApiError({ fields: { name: "Enter a name." } }) })
      .mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Down.", fields: {} }) });
    const { result } = renderHook(() => useForm(action, { name: "" }, { refresh: false }));

    await act(() => result.current.submit());
    expect(result.current.fieldErrors).toEqual({ name: "Enter a name." });
    expect(result.current.error).toBeNull();

    await act(() => result.current.submit());
    expect(result.current.fieldErrors).toEqual({});
    expect(result.current.error).toBe("Down.");
    expect(router.refresh).not.toHaveBeenCalled();

    act(() => result.current.reset({ name: "x" }));
    expect(result.current).toMatchObject({ values: { name: "x" }, error: null, fieldErrors: {} });
    act(() => result.current.reset());
    expect(result.current.values).toEqual({ name: "" });
  });
});

describe("useDialogForm", () => {
  it("opens clean, and closes after a good answer", async () => {
    const action = jest
      .fn<Promise<ActionResult<number>>, [V]>()
      .mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "No." }) })
      .mockResolvedValueOnce({ ok: true, data: 1 });
    const onSuccess = jest.fn();
    const { result } = renderHook(() => useDialogForm(action, { name: "" }, { onSuccess }));

    act(() => result.current.open());
    expect(result.current.isOpen).toBe(true);
    act(() => result.current.setValue("name", "Tea"));
    await act(() => result.current.submit());
    expect(result.current.isOpen).toBe(true);
    expect(result.current.error).toBe("No.");

    act(() => result.current.close());
    act(() => result.current.open());
    expect(result.current.values).toEqual({ name: "" });
    expect(result.current.error).toBeNull();

    await act(() => result.current.submit());
    expect(result.current.isOpen).toBe(false);
    expect(onSuccess).toHaveBeenCalledWith(1);
  });
});
