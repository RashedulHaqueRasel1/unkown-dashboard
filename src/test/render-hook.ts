import { act, createElement } from "react";
import { createRoot } from "react-dom/client";

// Tells React this is a test environment, so it flushes updates inside act().
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * Runs a hook inside a tiny component and exposes its latest return value.
 * Needs the jsdom environment: put `/** @jest-environment jsdom *\/` first.
 *
 *   const { result } = renderHook(() => useSignIn());
 *   await act(() => result.current.signIn(input));
 */
export function renderHook<T>(useHook: () => T) {
  const result = { current: undefined as T };

  function Probe() {
    result.current = useHook();
    return null;
  }

  const root = createRoot(document.createElement("div"));
  act(() => root.render(createElement(Probe)));

  return {
    result,
    /** Renders again, e.g. after changing a value the hook callback reads. */
    rerender: () => act(() => root.render(createElement(Probe))),
    unmount: () => act(() => root.unmount()),
  };
}

export { act };
