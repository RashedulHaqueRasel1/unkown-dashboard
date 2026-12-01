import { isApiConfigured } from "@/lib/api/config";
import { readSession } from "@/lib/api/cookies";
import { getInvite, getViewer } from "@/lib/api/staff-data";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeAdmin, makeInvite } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/cookies");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
// React's cache only dedupes inside a server render; in tests every call runs.
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

const session = jest.mocked(readSession);
const configured = jest.mocked(isApiConfigured);

describe("getViewer", () => {
  useApiMock();
  beforeEach(() => {
    session.mockResolvedValue("acc");
    configured.mockReturnValue(true);
  });

  it("is signed out without a session cookie, without calling the API", async () => {
    session.mockResolvedValue(null);
    await expect(getViewer()).resolves.toEqual({ state: "signed_out" });
    expect(apiMock.callCount()).toBe(0);
  });

  it("asks the API who is signed in", async () => {
    apiMock.succeedsWith(makeAdmin());
    await expect(getViewer()).resolves.toEqual({ state: "signed_in", user: makeAdmin() });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/staff/me" });
  });

  it("is signed out when the API no longer accepts the session", async () => {
    apiMock.failsWith({ code: "unauthenticated" }, 401);
    await expect(getViewer()).resolves.toEqual({ state: "signed_out" });
  });

  it("is unavailable when the API fails or isn't set up", async () => {
    apiMock.failsWith({ code: "server_error" }, 500);
    await expect(getViewer()).resolves.toMatchObject({ state: "unavailable", error: { code: "server_error" } });

    configured.mockReturnValue(false);
    await expect(getViewer()).resolves.toMatchObject({ state: "unavailable", error: { code: "api_not_configured" } });
  });
});

describe("getInvite", () => {
  useApiMock();
  beforeEach(() => configured.mockReturnValue(true));

  it("reads the invite without a session", async () => {
    apiMock.succeedsWith(makeInvite());
    await expect(getInvite("tok 1")).resolves.toMatchObject({ ok: true, data: makeInvite() });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/staff/invites/tok%201", requireAuth: false });
  });

  it("answers not found for an empty token, without calling the API", async () => {
    await expect(getInvite("")).resolves.toMatchObject({ ok: false, error: { code: "invite_not_found" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("passes expired and not-found answers through, and reports no API", async () => {
    apiMock.failsWith({ code: "invite_expired" }, 410);
    await expect(getInvite("tok")).resolves.toMatchObject({ ok: false, error: { code: "invite_expired" } });

    configured.mockReturnValue(false);
    await expect(getInvite("tok")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
  });
});
