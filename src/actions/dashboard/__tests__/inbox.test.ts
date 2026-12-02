import { markPauseSeen, readInboxCounts } from "@/actions/dashboard/inbox";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeInbox } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => undefined) }));

describe("inbox actions", () => {
  useApiMock();

  it("reads only the counts, with one item", async () => {
    apiMock.succeedsWith(makeInbox());
    await expect(readInboxCounts()).resolves.toMatchObject({ ok: true, data: { all: 12, kyc: 4 } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/inbox?limit=1", method: "GET", data: undefined });
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    apiMock.succeedsWith({ data: [] });
    await expect(readInboxCounts()).resolves.toMatchObject({ ok: false });
    log.mockRestore();
  });

  it("marks a company's pause as seen", async () => {
    apiMock.succeedsWith(undefined, 204);
    await expect(markPauseSeen("prd 1")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/inbox/company_pause/prd%201/seen", method: "POST", data: {} });
    const calls = apiMock.callCount();
    await expect(markPauseSeen("")).resolves.toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(apiMock.callCount()).toBe(calls);
  });
});
