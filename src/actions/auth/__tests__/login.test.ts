import { signIn, signOut, verifyCode } from "@/actions/auth/login";
import { isApiConfigured } from "@/lib/api/config";
import { clearSession, readRefreshToken, saveSession } from "@/lib/api/cookies";
import { currentPortal } from "@/lib/auth/current-portal";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeAdmin, makeChallenge, makeSession } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/cookies");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("@/lib/auth/current-portal", () => ({ currentPortal: jest.fn(async () => "admin") }));

const configured = jest.mocked(isApiConfigured);
const input = { email: "  Arif@Example.com ", password: "correct horse battery" };

beforeEach(() => {
  configured.mockReturnValue(true);
  jest.mocked(currentPortal).mockResolvedValue("admin");
  jest.mocked(saveSession).mockReset();
  jest.mocked(clearSession).mockReset();
});

describe("signIn", () => {
  useApiMock();

  it("checks the input before calling the API", async () => {
    await expect(signIn({ email: "", password: "" })).resolves.toMatchObject({
      ok: false,
      error: { code: "validation_failed", fields: { email: "Enter your email address.", password: "Enter your password." } },
    });
    await expect(signIn({ email: "arif", password: "x" })).resolves.toMatchObject({ error: { fields: { email: expect.stringMatching(/like name@example.com/) } } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("posts the portal from the address and a tidied email, and answers the challenge", async () => {
    jest.mocked(currentPortal).mockResolvedValue("company");
    apiMock.succeedsWith(makeChallenge());
    await expect(signIn(input)).resolves.toEqual({ ok: true, data: makeChallenge() });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/staff/auth/login",
      method: "POST",
      data: { portal: "company", email: "arif@example.com", password: "correct horse battery" },
    });
  });

  it.each([
    ["invalid_credentials", 401, undefined, "The email or password is wrong. Check them and try again."],
    ["wrong_portal", 403, undefined, "This account can't sign in here."],
    ["account_suspended", 403, undefined, "This account is suspended. Contact an admin."],
    ["too_many_attempts", 429, 900, "Too many attempts. Try again in 15 minutes."],
    ["too_many_attempts", 429, 45, "Too many attempts. Try again in 1 minute."],
    ["too_many_attempts", 429, undefined, "Too many attempts. Wait a few minutes, then try again."],
  ])("explains %s", async (code, status, retryAfterSeconds, message) => {
    apiMock.failsWith({ code, retryAfterSeconds }, status);
    await expect(signIn(input)).resolves.toMatchObject({ ok: false, error: { code, message } });
  });

  it("passes other errors through", async () => {
    apiMock.failsWith({ code: "server_error", message: "Down." }, 500);
    await expect(signIn(input)).resolves.toMatchObject({ ok: false, error: { message: "Down." } });
  });

  it("says when the API isn't set up", async () => {
    configured.mockReturnValue(false);
    await expect(signIn(input)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
  });
});

describe("verifyCode", () => {
  useApiMock();

  it("checks the code and the challenge first", async () => {
    await expect(verifyCode("chl_1", "12a456")).resolves.toMatchObject({ ok: false, error: { fields: { code: expect.any(String) } } });
    await expect(verifyCode("", "123456")).resolves.toMatchObject({ ok: false, error: { code: "challenge_expired" } });
    configured.mockReturnValue(false);
    await expect(verifyCode("chl_1", "123456")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("keeps the session and answers the user", async () => {
    apiMock.succeedsWith(makeSession());
    await expect(verifyCode("chl_1", "492013")).resolves.toEqual({ ok: true, data: makeAdmin() });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/staff/auth/2fa", method: "POST", data: { challengeToken: "chl_1", code: "492013" } });
    expect(saveSession).toHaveBeenCalledWith(makeSession());
  });

  it("explains a wrong code and saves nothing", async () => {
    apiMock.failsWith({ code: "invalid_code", attemptsLeft: 2 }, 401);
    await expect(verifyCode("chl_1", "000000")).resolves.toMatchObject({ ok: false, error: { message: expect.stringMatching(/2 tries left/) } });
    expect(saveSession).not.toHaveBeenCalled();
  });
});

describe("signOut", () => {
  useApiMock();

  it("tells the API, then clears the cookies", async () => {
    jest.mocked(readRefreshToken).mockResolvedValue("ref");
    apiMock.succeedsWith(undefined, 204);
    await expect(signOut()).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/staff/auth/logout", method: "POST", data: { refreshToken: "ref" } });
    expect(clearSession).toHaveBeenCalled();
  });

  it("still clears the cookies without a refresh token or an API", async () => {
    jest.mocked(readRefreshToken).mockResolvedValue(null);
    await signOut();
    configured.mockReturnValue(false);
    jest.mocked(readRefreshToken).mockResolvedValue("ref");
    await signOut();
    expect(apiMock.callCount()).toBe(0);
    expect(clearSession).toHaveBeenCalledTimes(2);
  });
});
