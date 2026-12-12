/** @jest-environment jsdom */
import { STALE_RELOAD_DELAY_MS, useServerAction } from "@/hooks/shared/useServerAction";
import { reloadOnce } from "@/lib/api/thrown";

jest.mock("@/lib/api/thrown", () => ({ ...jest.requireActual("@/lib/api/thrown"), reloadOnce: jest.fn(() => true) }));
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

  it("never throws: a thrown action answers as a failed one", async () => {
    const { result } = renderHook(() => useServerAction(async (): Promise<ActionResult<null>> => Promise.reject(new Error("boom"))));

    let res: ActionResult<null> | undefined;
    await act(async () => {
      res = await result.current.run();
    });
    expect(res).toMatchObject({ ok: false, error: { code: "action_failed" } });
    expect(result.current.pending).toBe(false);
  });

  it("reloads an out-of-date page once, after saying so", async () => {
    jest.useFakeTimers();
    const reload = jest.mocked(reloadOnce);
    const stale = new TypeError("Cannot read properties of null (reading 'enqueueModel')");
    const { result } = renderHook(() => useServerAction(async (): Promise<ActionResult<null>> => Promise.reject(stale)));

    let res: ActionResult<null> | undefined;
    await act(async () => {
      res = await result.current.run();
    });
    expect(res).toMatchObject({ ok: false, error: { code: "stale_page", message: expect.stringMatching(/reloading/) } });
    expect(reload).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(STALE_RELOAD_DELAY_MS);
    });
    expect(reload).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
