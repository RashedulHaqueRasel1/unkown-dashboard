import { universalApi } from "@/actions/universal-api";
import { ACCESS_COOKIE, ACT_AS_COOKIE } from "@/lib/api/config";
import { createCookieStore } from "@/test/next-mocks";

const store = createCookieStore();
let requestHeaders = new Headers();
const headersFn = jest.fn(async () => requestHeaders);
const cookiesFn = jest.fn(async () => store);
jest.mock("next/headers", () => ({ cookies: () => cookiesFn(), headers: () => headersFn() }));

const BASE = "https://api.example.test/api";
const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" }, ...init });

/** The URL and options of the only fetch call. */
const sent = () => {
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0];
  return { url, init, headers: init.headers as Record<string, string> };
};

beforeEach(() => {
  process.env.API_BASE_URL = BASE;
  store.reset();
  requestHeaders = new Headers();
  fetchMock.mockReset();
  headersFn.mockClear();
  cookiesFn.mockClear();
  global.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  delete process.env.API_BASE_URL;
});

describe("universalApi: request", () => {
  it("answers 'not connected' without calling fetch when API_BASE_URL is unset", async () => {
    delete process.env.API_BASE_URL;
    const res = await universalApi({ endpoint: "/stats" });
    expect(res).toMatchObject({ ok: false, status: 503, error: { code: "api_not_configured" } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("GETs base + endpoint with no body and no cache", async () => {
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "/stats" });
    const { url, init, headers } = sent();
    expect(url).toBe(`${BASE}/stats`);
    expect(init).toMatchObject({ method: "GET", cache: "no-store", body: undefined });
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(headers).toEqual({ Accept: "application/json" });
  });

  it("adds the leading slash when the endpoint has none", async () => {
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "stats" });
    expect(sent().url).toBe(`${BASE}/stats`);
  });

  it("sends data as JSON", async () => {
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "/auth/login", method: "POST", data: { email: "a@b.co" } });
    const { init, headers } = sent();
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ email: "a@b.co" }));
    expect(headers["Content-Type"]).toBe("application/json");
  });

  it("sends FormData as it is, letting fetch set the multipart header", async () => {
    fetchMock.mockResolvedValue(json({}));
    const form = new FormData();
    form.append("type", "passport");
    await universalApi({ endpoint: "/kyc/document", method: "POST", data: form });
    const { init, headers } = sent();
    expect(init.body).toBe(form);
    expect(headers["Content-Type"]).toBeUndefined();
  });

  it("sends an Idempotency-Key for a money-moving POST", async () => {
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "/wallet/withdrawals", method: "POST", data: {}, idempotencyKey: "k-1" });
    expect(sent().headers["Idempotency-Key"]).toBe("k-1");
  });

  it("sends the step-up token and the acting-as company when given", async () => {
    fetchMock.mockResolvedValue(json({}));
    await universalApi({
      endpoint: "/company/products/prd_1/campaign/resume",
      method: "POST",
      data: { reason: "Stock is back." },
      stepUpToken: "stp_1",
      walletToken: "wlt_1",
      actAsCompany: "co_1",
    });
    expect(sent().headers).toMatchObject({ "Step-Up-Token": "stp_1", "Wallet-Token": "wlt_1", "Act-As-Company": "co_1" });
  });

  it("sends the acting-as company on /company/* calls only, unless one is given", async () => {
    store.reset({ [ACCESS_COOKIE]: "tok", [ACT_AS_COOKIE]: JSON.stringify({ id: "co_1", name: "Dhaka Tea Co" }) });
    fetchMock.mockImplementation(async () => json({}));
    await universalApi({ endpoint: "/company/profile" });
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({ "Act-As-Company": "co_1" });
    await universalApi({ endpoint: "/admin/companies" });
    expect(fetchMock.mock.calls[1][1].headers).not.toHaveProperty("Act-As-Company");
    await universalApi({ endpoint: "/company/team", actAsCompany: "co_2" });
    expect(fetchMock.mock.calls[2][1].headers).toMatchObject({ "Act-As-Company": "co_2" });
  });

  it("ignores an acting-as cookie it can't read", async () => {
    store.reset({ [ACT_AS_COOKIE]: "garbage" });
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "/company/profile" });
    expect(sent().headers).not.toHaveProperty("Act-As-Company");
  });

  it("sends neither staff header when they are not given", async () => {
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "/admin/investors" });
    expect(sent().headers).not.toHaveProperty("Step-Up-Token");
    expect(sent().headers).not.toHaveProperty("Act-As-Company");
  });

  it("sends the access token as a Bearer header when the visitor has one", async () => {
    store.reset({ [ACCESS_COOKIE]: "tok" });
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "/me" });
    expect(sent().headers.Authorization).toBe("Bearer tok");
    expect(sent().headers).not.toHaveProperty("Cookie");
  });

  it("sends no token when nobody is signed in", async () => {
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "/me" });
    expect(sent().headers).not.toHaveProperty("Authorization");
  });

  it("forwards the visitor's IP", async () => {
    requestHeaders = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "/stats" });
    expect(sent().headers["X-Forwarded-For"]).toBe("203.0.113.7");
  });

  it("reads no cookies or headers for a cached public read", async () => {
    store.reset({ [ACCESS_COOKIE]: "tok" });
    fetchMock.mockResolvedValue(json({}));
    await universalApi({ endpoint: "/stats", requireAuth: false, forwardClientIp: false });
    expect(cookiesFn).not.toHaveBeenCalled();
    expect(headersFn).not.toHaveBeenCalled();
    expect(sent().headers).toEqual({ Accept: "application/json" });
  });
});

describe("universalApi: success", () => {
  it("returns the parsed body, status and timing", async () => {
    fetchMock.mockResolvedValue(json({ id: "1" }, { status: 201 }));
    const res = await universalApi({ endpoint: "/things", method: "POST", data: {} });
    expect(res).toEqual({ ok: true, status: 201, data: { id: "1" }, durationMs: expect.any(Number) });
  });

  it("returns a text answer as it is, for exports", async () => {
    fetchMock.mockResolvedValue(new Response("id,at\naud_1,2026-12-01", { status: 200, headers: { "Content-Type": "text/csv" } }));
    await expect(universalApi({ endpoint: "/admin/audit-log?format=csv", responseType: "text" })).resolves.toMatchObject({ ok: true, data: "id,at\naud_1,2026-12-01" });
    expect(sent().headers.Accept).toMatch(/text\/csv/);
  });

  it("still reads an export's error as JSON", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "forbidden", message: "No." } }, { status: 403 }));
    await expect(universalApi({ endpoint: "/admin/audit-log?format=csv", responseType: "text" })).resolves.toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  it("returns undefined data for 204 No Content", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(universalApi({ endpoint: "/auth/logout", method: "POST" })).resolves.toMatchObject({
      ok: true,
      status: 204,
      data: undefined,
    });
  });

  it("never writes cookies: actions save tokens themselves", async () => {
    fetchMock.mockResolvedValue(json({}, { headers: { "Set-Cookie": "anything=1; Path=/" } }));
    await universalApi({ endpoint: "/auth/login", method: "POST", data: {} });
    expect(store.__setCalls).toHaveLength(0);
  });
});

describe("universalApi: failure", () => {
  it("maps the API's error body: lower-case code, first message per field", async () => {
    fetchMock.mockResolvedValue(
      json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid input", details: { mobile: ["Invalid mobile number", "Too short"], code: ["OTP must be 6 digits"] } } },
        { status: 400 },
      ),
    );
    const res = await universalApi({ endpoint: "/auth/otp/verify", method: "POST", data: {} });
    expect(res).toMatchObject({
      ok: false,
      status: 400,
      error: { code: "validation_error", message: "Invalid input", fields: { mobile: "Invalid mobile number", code: "OTP must be 6 digits" } },
    });
  });

  it("leaves fields out when details has no messages", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "X", message: "m", details: { a: [1] } } }, { status: 400 }));
    const res = await universalApi({ endpoint: "/x" });
    if (res.ok) throw new Error("expected a failure");
    expect(res.error.fields).toBeUndefined();
  });

  it("maps an error body with fields and extras", async () => {
    fetchMock.mockResolvedValue(
      json(
        { error: { code: "otp_invalid", message: "Wrong code.", fields: { code: "Wrong code." }, attemptsLeft: 2, retryAfterSeconds: 30 } },
        { status: 400 },
      ),
    );
    await expect(universalApi({ endpoint: "/x", method: "POST", data: {} })).resolves.toEqual({
      ok: false,
      status: 400,
      error: { code: "otp_invalid", message: "Wrong code.", fields: { code: "Wrong code." }, attemptsLeft: 2, retryAfterSeconds: 30, status: 400 },
      durationMs: expect.any(Number),
    });
  });

  it("passes step_up_required through so the console can ask for the code", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "STEP_UP_REQUIRED", message: "Enter your code." } }, { status: 403 }));
    const res = await universalApi({ endpoint: "/admin/withdrawals/wd_9/approve", method: "POST", data: {} });
    expect(res).toMatchObject({ ok: false, status: 403, error: { code: "step_up_required" } });
    expect(res).not.toHaveProperty("unauthorized");
  });

  it("falls back to the Retry-After header on a 429", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "rate_limited", message: "Slow down." } }, { status: 429, headers: { "Retry-After": "45" } }));
    const res = await universalApi({ endpoint: "/x" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.retryAfterSeconds).toBe(45);
  });

  it("fills in a message when the error body has only a code", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "conflict" } }, { status: 409 }));
    const res = await universalApi({ endpoint: "/x" });
    if (res.ok) throw new Error("expected a failure");
    expect(res.error.message).toMatch(/something went wrong/i);
  });

  it("keeps a 5xx code but shows people our own message", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "INTERNAL", message: "NullPointerException at Ledger.post" } }, { status: 500 }));
    const res = await universalApi({ endpoint: "/x" });
    if (res.ok) throw new Error("expected a failure");
    expect(res.error.code).toBe("internal");
    expect(res.error.message).toMatch(/something went wrong on our side/i);
  });

  it("flags a 401 as unauthorized", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "unauthenticated", message: "Sign in." } }, { status: 401 }));
    await expect(universalApi({ endpoint: "/me" })).resolves.toMatchObject({ ok: false, status: 401, unauthorized: true });
  });

  it("reports an error body in another shape as unexpected", async () => {
    fetchMock.mockResolvedValue(json({ message: "Bad gateway" }, { status: 502 }));
    await expect(universalApi({ endpoint: "/x" })).resolves.toMatchObject({
      ok: false,
      status: 502,
      error: { code: "server_error", status: 502 },
    });
  });

  it("reports a body that is not JSON as unexpected", async () => {
    fetchMock.mockResolvedValue(new Response("<html>oops</html>", { status: 200 }));
    await expect(universalApi({ endpoint: "/x" })).resolves.toMatchObject({
      ok: false,
      status: 200,
      error: { code: "unexpected_response" },
    });
  });

  it("reports a fetch that throws as a network error", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(universalApi({ endpoint: "/x" })).resolves.toMatchObject({ ok: false, status: 0, error: { code: "network_error" } });
  });

  it("reports a timeout separately from a network error", async () => {
    fetchMock.mockRejectedValue(new DOMException("The operation timed out.", "TimeoutError"));
    await expect(universalApi({ endpoint: "/x", timeoutMs: 5 })).resolves.toMatchObject({ ok: false, status: 0, error: { code: "timeout" } });
  });

  it("waits 30 seconds for a read or a write, unless told otherwise", async () => {
    const timeout = jest.spyOn(AbortSignal, "timeout");
    fetchMock.mockImplementation(async () => json({}));
    await universalApi({ endpoint: "/x" });
    await universalApi({ endpoint: "/x", method: "POST", data: {} });
    await universalApi({ endpoint: "/x", timeoutMs: 2_000 });
    expect(timeout.mock.calls.map(([ms]) => ms)).toEqual([30_000, 30_000, 2_000]);
    timeout.mockRestore();
  });
});
