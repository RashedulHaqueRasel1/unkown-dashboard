import { markAllCompanyNotificationsRead, markCompanyNotificationRead, readCompanyNotifications } from "@/actions/notifications/company";
import { apiMock, useApiMock } from "@/test/api-mock";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => undefined) }));

const item = { id: "cn_1", type: "product_live", title: "Tea is live", body: "Investors can invest now.", productId: "prd_1", createdAt: "2026-12-10T09:00:00Z", readAt: null };

describe("company notification actions", () => {
  useApiMock();

  it("reads the bell's list and unread count", async () => {
    apiMock.succeedsWith({ data: [item, { id: "bad" }], unreadCount: 1 });
    await expect(readCompanyNotifications()).resolves.toEqual({ ok: true, data: { data: [item], unreadCount: 1 } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/notifications?limit=30", method: "GET", data: undefined });
  });

  it("marks all, or one, as read", async () => {
    apiMock.succeedsWith({ unreadCount: 0 });
    await expect(markAllCompanyNotificationsRead()).resolves.toEqual({ ok: true, data: { unreadCount: 0 } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/notifications/read-all", method: "POST", data: {} });
    apiMock.succeedsWith({ unreadCount: 2 });
    await expect(markCompanyNotificationRead("cn 1")).resolves.toEqual({ ok: true, data: { unreadCount: 2 } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/notifications/cn%201/read", method: "POST", data: {} });
    const calls = apiMock.callCount();
    await expect(markCompanyNotificationRead("")).resolves.toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(apiMock.callCount()).toBe(calls);
  });
});
