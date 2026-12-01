/** @jest-environment jsdom */
import { useServerAction } from "@/hooks/shared/useServerAction";
import { act, renderHook } from "@/test/render-hook";
import type { ActionResult } from "@/types/shared";

/** A promise the test settles by hand, to look at `pending` mid-flight. */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("useServerAction", () => {
  it("passes the arguments through and returns the action's result", async () => {
    const action = jest.fn(async (a: string, b: number): Promise<ActionResult<string>> => ({ ok: true, data: `${a}${b}` }));
    const { result } = renderHook(() => useServerAction(action));

    let res: ActionResult<string> | undefined;
    await act(async () => {
      res = await result.current.run("x", 1);
    });

    expect(action).toHaveBeenCalledWith("x", 1);
    expect(res).toEqual({ ok: true, data: "x1" });
  });

  it("is pending only while the action runs", async () => {
    const call = deferred<ActionResult<null>>();
    const { result } = renderHook(() => useServerAction(() => call.promise));
    expect(result.current.pending).toBe(false);

    let running!: Promise<ActionResult<null>>;
    act(() => {
      running = result.current.run();
    });
    expect(result.current.pending).toBe(true);

    await act(async () => {
      call.resolve({ ok: false, error: { code: "x", message: "x" } });
      await running;
    });
    expect(result.current.pending).toBe(false);
  });

  it("stops pending when the action throws, and rethrows", async () => {
    const { result } = renderHook(() => useServerAction(async () => Promise.reject(new Error("boom"))));

    await act(async () => {
      await expect(result.current.run()).rejects.toThrow("boom");
    });
    expect(result.current.pending).toBe(false);
  });
});
