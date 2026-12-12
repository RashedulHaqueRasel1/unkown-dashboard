/** @jest-environment jsdom */
import { markAllCompanyNotificationsRead, readCompanyNotifications } from "@/actions/notifications/company";
import { BELL_POLL_MS, useCompanyNotifications } from "@/hooks/notifications/useCompanyNotifications";
import { makeApiError } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/notifications/company", () => ({ readCompanyNotifications: jest.fn(), markAllCompanyNotificationsRead: jest.fn() }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const item = { id: "cn_1", type: "product_live", title: "Tea is live", body: "", productId: null, createdAt: "2026-12-10T09:00:00Z", readAt: null };

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.useRealTimers());

describe("useCompanyNotifications", () => {
  it("loads, asks again every minute, and marks all read when opened", async () => {
    jest.useFakeTimers();
    jest.mocked(readCompanyNotifications).mockResolvedValue(ok({ data: [item], unreadCount: 1 }));
    jest.mocked(markAllCompanyNotificationsRead).mockResolvedValue(ok({ unreadCount: 0 }));
    const { result, unmount } = renderHook(() => useCompanyNotifications(true));
    await act(async () => {});
    expect(result.current).toMatchObject({ unread: 1, loaded: true, failed: false, open: false });
    expect(result.current.items).toHaveLength(1);
    await act(async () => {
      jest.advanceTimersByTime(BELL_POLL_MS);
    });
    expect(readCompanyNotifications).toHaveBeenCalledTimes(2);

    await act(() => result.current.toggle());
    expect(result.current.open).toBe(true);
    expect(result.current.unread).toBe(0);
    expect(markAllCompanyNotificationsRead).toHaveBeenCalledTimes(1);
    act(() => result.current.close());
    expect(result.current.open).toBe(false);
    await act(() => result.current.toggle());
    expect(markAllCompanyNotificationsRead).toHaveBeenCalledTimes(1);
    unmount();
  });

  it("says when it failed, and asks nothing when off", async () => {
    jest.mocked(readCompanyNotifications).mockResolvedValue({ ok: false, error: makeApiError() });
    const { result } = renderHook(() => useCompanyNotifications(true));
    await act(async () => {});
    expect(result.current).toMatchObject({ failed: true, loaded: false, unread: 0, items: [] });
    jest.clearAllMocks();
    renderHook(() => useCompanyNotifications(false));
    expect(readCompanyNotifications).not.toHaveBeenCalled();
  });
});
