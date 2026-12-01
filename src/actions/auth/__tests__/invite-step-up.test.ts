import { acceptInvite } from "@/actions/auth/invite";
import { confirmStepUp } from "@/actions/auth/step-up";
import { isApiConfigured } from "@/lib/api/config";
import { saveStepUpToken } from "@/lib/api/cookies";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeSetup } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/cookies");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const configured = jest.mocked(isApiConfigured);
const password = "a long enough password";

beforeEach(() => configured.mockReturnValue(true));

describe("acceptInvite", () => {
  useApiMock();

  it("checks the token and the password first", async () => {
    await expect(acceptInvite("", password)).resolves.toMatchObject({ ok: false, error: { code: "invite_not_found" } });
    await expect(acceptInvite("tok", "short")).resolves.toMatchObject({ ok: false, error: { fields: { password: "Use at least 12 characters." } } });
    configured.mockReturnValue(false);
    await expect(acceptInvite("tok", password)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("sets the password and answers the authenticator setup", async () => {
    apiMock.succeedsWith(makeSetup());
    await expect(acceptInvite("tok/1", password)).resolves.toEqual({ ok: true, data: makeSetup() });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/staff/invites/tok%2F1/accept", method: "POST", data: { password }, requireAuth: false });
  });

  it.each([
    ["invite_expired", 410, "This invite has expired. Ask for a new one."],
    ["invite_not_found", 404, expect.stringMatching(/used already/)],
  ])("explains %s", async (code, status, message) => {
    apiMock.failsWith({ code }, status);
    await expect(acceptInvite("tok", password)).resolves.toMatchObject({ ok: false, error: { code, message } });
  });

  it("passes the API's password rules through", async () => {
    apiMock.failsWith({ code: "validation_failed", message: "Pick another.", fields: { password: "This password appears in a breach." } }, 422);
    await expect(acceptInvite("tok", password)).resolves.toMatchObject({ ok: false, error: { fields: { password: "This password appears in a breach." } } });
  });
});

describe("confirmStepUp", () => {
  useApiMock();
  beforeEach(() => jest.mocked(saveStepUpToken).mockReset());

  it("checks the code first", async () => {
    await expect(confirmStepUp("12")).resolves.toMatchObject({ ok: false, error: { fields: { code: expect.any(String) } } });
    configured.mockReturnValue(false);
    await expect(confirmStepUp("123456")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("keeps the token in a cookie and only tells the browser when it expires", async () => {
    apiMock.succeedsWith({ stepUpToken: "stp_1", expiresAt: "2026-12-01T15:22:00Z" });
    await expect(confirmStepUp("118204")).resolves.toEqual({ ok: true, data: { expiresAt: "2026-12-01T15:22:00Z" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/staff/auth/step-up", method: "POST", data: { code: "118204" } });
    expect(saveStepUpToken).toHaveBeenCalledWith("stp_1", "2026-12-01T15:22:00Z");
  });

  it("explains a wrong code", async () => {
    apiMock.failsWith({ code: "invalid_code", attemptsLeft: 4 }, 401);
    await expect(confirmStepUp("000000")).resolves.toMatchObject({ ok: false, error: { message: expect.stringMatching(/4 tries left/) } });
    expect(saveStepUpToken).not.toHaveBeenCalled();
  });
});
