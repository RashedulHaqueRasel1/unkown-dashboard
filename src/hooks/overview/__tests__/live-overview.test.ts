/** @jest-environment jsdom */
import { readOverview } from "@/actions/overview/overview";
import { RECONNECT_MS, REFRESH_MS, SIGNAL_DEBOUNCE_MS, useLiveOverview } from "@/hooks/overview/useLiveOverview";
import { makeApiError, makeOverview } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/overview/overview", () => ({ readOverview: jest.fn() }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const START = Date.parse("2026-12-10T15:30:00Z");

/** A stand-in for the browser's EventSource: tests open, signal and close it by hand. */
class FakeSource {
  static CLOSED = 2;
  static all: FakeSource[] = [];
  readyState = 0;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  listeners: Record<string, (() => void)[]> = {};
  closed = false;
  constructor(public url: string) {
    FakeSource.all.push(this);
  }
  addEventListener(type: string, fn: () => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  close() {
    this.closed = true;
    this.readyState = FakeSource.CLOSED;
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  signal() {
    for (const fn of this.listeners.change ?? []) fn();
  }
  refuse() {
    this.readyState = FakeSource.CLOSED;
    this.onerror?.();
  }
}

const latest = () => FakeSource.all[FakeSource.all.length - 1];
let hidden = false;

beforeAll(() => {
  Object.defineProperty(window, "EventSource", { value: FakeSource, configurable: true, writable: true });
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
});
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  FakeSource.all = [];
  hidden = false;
  window.history.replaceState(null, "", "/");
});
afterEach(() => jest.useRealTimers());

describe("useLiveOverview", () => {
  it("opens the stream and reads again shortly after a burst of signals, once", async () => {
    jest.mocked(readOverview).mockResolvedValue(ok(makeOverview({ version: 8 })));
    const { result, unmount } = renderHook(() => useLiveOverview(makeOverview(), "today", START));
    expect(result.current).toMatchObject({ mode: "connecting", range: "today", updatedAt: START, switching: false });
    expect(latest().url).toBe("/api/live");
    act(() => latest().open());
    expect(result.current.mode).toBe("live");

    act(() => {
      latest().signal();
      latest().signal();
      latest().signal();
    });
    expect(readOverview).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(SIGNAL_DEBOUNCE_MS);
    });
    expect(readOverview).toHaveBeenCalledTimes(1);
    expect(result.current.data?.version).toBe(8);

    // Reads again now and then even without a signal, so rolling windows move.
    await act(async () => {
      jest.advanceTimersByTime(REFRESH_MS);
    });
    expect(readOverview).toHaveBeenCalledTimes(2);
    unmount();
    expect(latest().closed).toBe(true);
  });

  it("switches filters: a new one dims until it lands, a known one shows at once", async () => {
    let resolve: (v: unknown) => void = () => {};
    jest.mocked(readOverview).mockImplementationOnce(() => new Promise((r) => (resolve = r as never)));
    const { result } = renderHook(() => useLiveOverview(makeOverview(), "today", START));
    act(() => result.current.setRange("7d"));
    expect(result.current).toMatchObject({ range: "7d", switching: true });
    expect(window.location.search).toBe("?range=7d");
    expect(readOverview).toHaveBeenLastCalledWith("7d");
    await act(async () => resolve(ok(makeOverview({ range: "7d", version: 9 }))));
    expect(result.current).toMatchObject({ switching: false, data: { range: "7d" } });

    jest.mocked(readOverview).mockResolvedValue(ok(makeOverview({ version: 10 })));
    act(() => result.current.setRange("today"));
    expect(result.current).toMatchObject({ range: "today", switching: false, data: { range: "today" } });
    await act(async () => {});
    act(() => result.current.setRange("today"));
    expect(readOverview).toHaveBeenCalledTimes(2);
  });

  it("drops an answer for a filter that was left while it was being read", async () => {
    const pending: ((v: unknown) => void)[] = [];
    jest.mocked(readOverview).mockImplementation(() => new Promise((r) => pending.push(r as never)));
    const { result } = renderHook(() => useLiveOverview(makeOverview(), "today", START));
    act(() => result.current.setRange("7d"));
    act(() => result.current.setRange("1m"));
    await act(async () => pending[0](ok(makeOverview({ range: "7d" }))));
    expect(result.current.data?.range).toBe("today");
    expect(readOverview).toHaveBeenLastCalledWith("1m");
    await act(async () => pending[1](ok(makeOverview({ range: "1m" }))));
    expect(result.current).toMatchObject({ range: "1m", switching: false, data: { range: "1m" } });
  });

  it("polls when the stream is refused and tries it again later", async () => {
    jest.mocked(readOverview).mockResolvedValue(ok(makeOverview()));
    const { result } = renderHook(() => useLiveOverview(makeOverview(), "today", START));
    act(() => latest().refuse());
    expect(result.current.mode).toBe("polling");
    await act(async () => {
      jest.advanceTimersByTime(REFRESH_MS);
    });
    expect(readOverview).toHaveBeenCalledTimes(1);
    await act(async () => {
      jest.advanceTimersByTime(RECONNECT_MS - REFRESH_MS);
    });
    expect(FakeSource.all).toHaveLength(2);
    act(() => latest().open());
    expect(result.current.mode).toBe("live");
  });

  it("keeps the last figures and says so when a read fails", async () => {
    jest.mocked(readOverview).mockResolvedValue({ ok: false, error: makeApiError({ message: "API down" }) });
    const { result } = renderHook(() => useLiveOverview(makeOverview(), "today", START));
    await act(async () => result.current.reload());
    expect(result.current.error).toBe("API down");
    expect(result.current.data?.version).toBe(7);
  });

  it("waits while the tab is hidden and catches up when it shows", async () => {
    jest.mocked(readOverview).mockResolvedValue(ok(makeOverview()));
    renderHook(() => useLiveOverview(makeOverview(), "today", START));
    hidden = true;
    act(() => latest().signal());
    await act(async () => {
      jest.advanceTimersByTime(SIGNAL_DEBOUNCE_MS);
    });
    expect(readOverview).not.toHaveBeenCalled();
    hidden = false;
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(readOverview).toHaveBeenCalledTimes(1);
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(readOverview).toHaveBeenCalledTimes(1);
  });

  it("reads at once when it starts without figures, and polls where there is no EventSource", async () => {
    jest.mocked(readOverview).mockResolvedValue(ok(makeOverview()));
    const saved = window.EventSource;
    // @ts-expect-error: a browser without EventSource
    delete window.EventSource;
    const { result } = renderHook(() => useLiveOverview(null, "today", START));
    expect(result.current.updatedAt).toBeNull();
    await act(async () => {});
    expect(result.current.mode).toBe("polling");
    expect(result.current.data?.version).toBe(7);
    Object.defineProperty(window, "EventSource", { value: saved, configurable: true, writable: true });
  });
});
