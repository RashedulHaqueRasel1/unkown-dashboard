/** @jest-environment jsdom */
import { useMobileMenu } from "@/hooks/shell/useMobileMenu";
import { useDialog, useDisclosure, useRefresh } from "@/hooks/ui/useUi";
import { act, renderHook } from "@/test/render-hook";

const router = { refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

describe("useDisclosure", () => {
  it("opens, closes and toggles", () => {
    const { result } = renderHook(() => useDisclosure());
    act(() => result.current.show());
    expect(result.current.open).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.open).toBe(false);
    act(() => result.current.toggle());
    act(() => result.current.hide());
    expect(result.current.open).toBe(false);
  });
});

describe("useDialog", () => {
  it("opens and closes the native dialog with `open`", () => {
    const dialog = document.createElement("dialog");
    // jsdom has no showModal.
    dialog.showModal = jest.fn(() => dialog.setAttribute("open", ""));
    dialog.close = jest.fn(() => dialog.removeAttribute("open"));

    let open = false;
    const { result, rerender } = renderHook(() => {
      const ref = useDialog(open);
      // Attach the element the way React would for <dialog ref={ref}>.
      (ref as { current: HTMLDialogElement | null }).current = dialog;
      return ref;
    });
    expect(result.current.current).toBe(dialog);

    open = true;
    rerender();
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    open = false;
    rerender();
    expect(dialog.close).toHaveBeenCalledTimes(1);
  });

  it("does nothing before the dialog exists", () => {
    expect(() => renderHook(() => useDialog(true))).not.toThrow();
  });
});

describe("useRefresh", () => {
  it("asks the router for the screen again", () => {
    const { result } = renderHook(() => useRefresh());
    act(() => result.current.refresh());
    expect(router.refresh).toHaveBeenCalled();
  });
});

describe("useMobileMenu", () => {
  it("opens and closes the menu", () => {
    const { result } = renderHook(() => useMobileMenu());
    act(() => result.current.show());
    expect(result.current.open).toBe(true);
    act(() => result.current.hide());
    expect(result.current.open).toBe(false);
  });
});
