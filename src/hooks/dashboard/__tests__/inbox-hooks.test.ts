/** @jest-environment jsdom */
import { markPauseSeen, readInboxCounts } from "@/actions/dashboard/inbox";
import { INBOX_POLL_MS, useInboxBadge, useInboxCount, useMarkSeen } from "@/hooks/dashboard/useInbox";
import { makeApiError, makeInbox } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/dashboard/inbox", () => ({ readInboxCounts: jest.fn(), markPauseSeen: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const failed = { ok: false as const, error: makeApiError({ message: "Something went wrong." }) };
const setVisibility = (state: DocumentVisibilityState) => Object.defineProperty(document, "visibilityState", { value: state, configurable: true });

beforeEach(() => {
  jest.clearAllMocks();
  setVisibility("visible");
});

describe("useInboxCount", () => {
  afterEach(() => jest.useRealTimers());

  it("asks now and every 30 seconds while the tab shows", async () => {
    jest.useFakeTimers();
    jest.mocked(readInboxCounts).mockResolvedValueOnce(ok(makeInbox().counts)).mockResolvedValue(ok({ ...makeInbox().counts, all: 3 }));
    const { result, unmount } = renderHook(() => useInboxCount(true));
    await act(async () => {});
    expect(result.current.count).toBe(12);

    await act(async () => {
      jest.advanceTimersByTime(INBOX_POLL_MS);
    });
    expect(result.current.count).toBe(3);
    expect(readInboxCounts).toHaveBeenCalledTimes(2);

    setVisibility("hidden");
    await act(async () => {
      jest.advanceTimersByTime(INBOX_POLL_MS);
    });
    expect(readInboxCounts).toHaveBeenCalledTimes(2);

    jest.mocked(readInboxCounts).mockResolvedValue(failed);
    setVisibility("visible");
    await act(async () => {
      jest.advanceTimersByTime(INBOX_POLL_MS);
    });
    expect(result.current.count).toBeNull();
    await act(async () => result.current.reload());
    expect(readInboxCounts).toHaveBeenCalledTimes(4);
    unmount();
    await act(async () => {
      jest.advanceTimersByTime(INBOX_POLL_MS);
    });
    expect(readInboxCounts).toHaveBeenCalledTimes(4);
  });

  it("asks nothing when the person has no inbox", async () => {
    const { result } = renderHook(() => useInboxCount(false));
    await act(async () => {});
    expect(result.current.count).toBeNull();
    expect(readInboxCounts).not.toHaveBeenCalled();
  });

  it("ignores an answer that comes after the menu went away", async () => {
    let answer: (v: Awaited<ReturnType<typeof readInboxCounts>>) => void = () => {};
    jest.mocked(readInboxCounts).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { result, unmount } = renderHook(() => useInboxCount(true));
    unmount();
    await act(async () => answer(ok(makeInbox().counts)));
    expect(result.current.count).toBeNull();
  });

  it("reads no count without a provider", () => {
    const { result } = renderHook(() => useInboxBadge());
    expect(result.current.count).toBeNull();
    expect(() => result.current.reload()).not.toThrow();
  });
});

describe("useMarkSeen", () => {
  it("marks it seen and refreshes, or says why not", async () => {
    jest.mocked(markPauseSeen).mockResolvedValueOnce(ok(null)).mockResolvedValue(failed);
    const { result } = renderHook(() => useMarkSeen("prd_1"));
    await act(() => result.current.mark());
    expect(markPauseSeen).toHaveBeenCalledWith("prd_1");
    expect(router.refresh).toHaveBeenCalled();
    expect(result.current.error).toBeNull();
    await act(() => result.current.mark());
    expect(result.current.error).toBe("Something went wrong.");
  });
});
