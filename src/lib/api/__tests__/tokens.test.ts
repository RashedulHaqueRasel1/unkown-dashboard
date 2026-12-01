import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/api/config";
import { SESSION_MAX_SECONDS, __resetRefreshCache, refreshSession, secondsUntil, sessionCookies } from "@/lib/api/tokens";
import { makeSession } from "@/test/factories";

const BASE = "https://api.example.test/api";
const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  process.env.API_BASE_URL = BASE;
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  __resetRefreshCache();
});
afterAll(() => {
  delete process.env.API_BASE_URL;
});

describe("sessionCookies", () => {
  const now = Date.parse("2026-12-01T15:17:00Z");

  it("keeps the access token until a little before it expires, HttpOnly and SameSite=Strict", () => {
    const [access, refresh] = sessionCookies(makeSession({ accessExpiresAt: "2026-12-01T15:32:00Z" }), now);
    expect(access).toMatchObject({ name: ACCESS_COOKIE, value: "acc", options: { maxAge: 870, httpOnly: true, sameSite: "strict", path: "/" } });
    expect(refresh).toMatchObject({ name: REFRESH_COOKIE, value: "ref", options: { maxAge: SESSION_MAX_SECONDS } });
  });

  it("never gives the access cookie less than a minute", () => {
    expect(sessionCookies(makeSession({ accessExpiresAt: "2026-12-01T15:17:10Z" }), now)[0].options.maxAge).toBe(60);
  });

  it("secondsUntil floors at the given minimum", () => {
    expect(secondsUntil("2026-12-01T15:18:00Z", now)).toBe(60);
    expect(secondsUntil("2026-12-01T15:16:00Z", now, 1)).toBe(1);
    expect(secondsUntil("2026-12-01T15:27:00Z", now)).toBe(600);
  });
});

describe("refreshSession", () => {
  it("swaps the refresh token for a new session", async () => {
    fetchMock.mockResolvedValue(json(makeSession({ accessToken: "acc2" })));
    await expect(refreshSession("ref")).resolves.toMatchObject({ ok: true, session: { accessToken: "acc2" } });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE}/staff/auth/refresh`);
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify({ refreshToken: "ref" }) });
  });

  it("shares one call between concurrent refreshes of the same token", async () => {
    fetchMock.mockResolvedValue(json(makeSession()));
    await Promise.all([refreshSession("ref"), refreshSession("ref")]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([400, 401, 403])("ends the session on %i", async (status) => {
    fetchMock.mockResolvedValue(json({ error: { code: "unauthenticated" } }, status));
    await expect(refreshSession("ref")).resolves.toEqual({ ok: false, rejected: true });
  });

  it("keeps the token for another try on a server error or a network failure", async () => {
    fetchMock.mockResolvedValueOnce(json({}, 503));
    await expect(refreshSession("a")).resolves.toEqual({ ok: false, rejected: false });
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(refreshSession("b")).resolves.toEqual({ ok: false, rejected: false });
  });

  it("forgets a hiccup, so the next request tries again", async () => {
    fetchMock.mockResolvedValueOnce(json({}, 503)).mockResolvedValueOnce(json(makeSession()));
    await refreshSession("ref");
    await new Promise((r) => setTimeout(r, 0));
    await expect(refreshSession("ref")).resolves.toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("treats an answer in the wrong shape as a hiccup, not the end of the session", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(json({ accessToken: 1 }));
    await expect(refreshSession("ref")).resolves.toEqual({ ok: false, rejected: false });
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("POST /staff/auth/refresh"));
    spy.mockRestore();
  });

  it("does nothing without an API", async () => {
    delete process.env.API_BASE_URL;
    await expect(refreshSession("ref")).resolves.toEqual({ ok: false, rejected: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("drops shared answers after 30 seconds", async () => {
    const now = jest.spyOn(Date, "now");
    now.mockReturnValue(1_000_000);
    fetchMock.mockResolvedValue(json(makeSession()));
    await refreshSession("ref");
    now.mockReturnValue(1_000_000 + 31_000);
    await refreshSession("ref");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    now.mockRestore();
  });
});
