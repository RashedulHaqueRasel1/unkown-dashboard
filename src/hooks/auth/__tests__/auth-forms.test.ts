/** @jest-environment jsdom */
import type { FormEvent } from "react";
import { acceptInvite } from "@/actions/auth/invite";
import { signIn, signOut, verifyCode } from "@/actions/auth/login";
import { useInviteForm } from "@/hooks/auth/useInviteForm";
import { useLoginForm } from "@/hooks/auth/useLoginForm";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { makeAdmin, makeApiError, makeChallenge, makeSetup } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/auth/login", () => ({ signIn: jest.fn(), verifyCode: jest.fn(), signOut: jest.fn() }));
jest.mock("@/actions/auth/invite", () => ({ acceptInvite: jest.fn() }));

const router = { replace: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const submitEvent = () => ({ preventDefault: jest.fn() }) as unknown as FormEvent<HTMLFormElement>;

beforeEach(() => {
  jest.mocked(signIn).mockReset();
  jest.mocked(verifyCode).mockReset();
  jest.mocked(acceptInvite).mockReset();
  router.replace.mockReset();
  router.refresh.mockReset();
});

describe("useLoginForm", () => {
  function fill(result: { current: ReturnType<typeof useLoginForm> }) {
    act(() => {
      result.current.setEmail("arif@example.com");
      result.current.setPassword("pw");
    });
  }

  it("signs in with the password, then the code, then opens the page asked for", async () => {
    jest.mocked(signIn).mockResolvedValue({ ok: true, data: makeChallenge() });
    jest.mocked(verifyCode).mockResolvedValue({ ok: true, data: makeAdmin() });
    const { result } = renderHook(() => useLoginForm("/withdrawals"));

    fill(result);
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(signIn).toHaveBeenCalledWith({ email: "arif@example.com", password: "pw" });
    expect(result.current.challenge).toEqual(makeChallenge());

    await act(() => result.current.submitCode("492013"));
    expect(verifyCode).toHaveBeenCalledWith("chl_8d2", "492013");
    expect(result.current.signedIn).toBe(true);
    expect(result.current.pending).toBe(true);
    expect(router.replace).toHaveBeenCalledWith("/withdrawals");
    expect(router.refresh).toHaveBeenCalled();
  });

  it("never follows a redirect to another site", async () => {
    jest.mocked(signIn).mockResolvedValue({ ok: true, data: makeChallenge() });
    jest.mocked(verifyCode).mockResolvedValue({ ok: true, data: makeAdmin() });
    const { result } = renderHook(() => useLoginForm("https://evil.example"));
    await act(() => result.current.handleSubmit(submitEvent()));
    await act(() => result.current.submitCode("492013"));
    expect(router.replace).toHaveBeenCalledWith("/");
  });

  it("shows field errors and form errors from sign-in", async () => {
    const { result } = renderHook(() => useLoginForm());
    jest.mocked(signIn).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "validation_failed", fields: { email: "Enter your email address." } }) });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.fieldErrors).toEqual({ email: "Enter your email address." });

    jest.mocked(signIn).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "This account can't sign in here." }) });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.error).toBe("This account can't sign in here.");
    expect(result.current.fieldErrors).toEqual({});
  });

  it("keeps the code step on a wrong code, and goes back when the challenge is over", async () => {
    jest.mocked(signIn).mockResolvedValue({ ok: true, data: makeChallenge() });
    const { result } = renderHook(() => useLoginForm());
    fill(result);
    await act(() => result.current.handleSubmit(submitEvent()));

    jest.mocked(verifyCode).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "invalid_code", message: "Wrong. 2 tries left." }) });
    await act(() => result.current.submitCode("000000"));
    expect(result.current.codeError).toBe("Wrong. 2 tries left.");
    expect(result.current.challenge).not.toBeNull();

    jest.mocked(verifyCode).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "validation_failed", fields: { code: "Enter the 6-digit code." } }) });
    await act(() => result.current.submitCode("1"));
    expect(result.current.codeError).toBe("Enter the 6-digit code.");

    jest.mocked(verifyCode).mockResolvedValueOnce({ ok: false, error: makeApiError({ restart: true, message: "Sign in again." }) });
    await act(() => result.current.submitCode("000000"));
    expect(result.current.challenge).toBeNull();
    expect(result.current.password).toBe("");
    expect(result.current.error).toBe("Sign in again.");
  });

  it("goes back to the password step, toggles the password, and ignores a code without a challenge", async () => {
    jest.mocked(signIn).mockResolvedValue({ ok: true, data: makeChallenge() });
    const { result } = renderHook(() => useLoginForm());
    await act(() => result.current.submitCode("123456"));
    expect(verifyCode).not.toHaveBeenCalled();

    await act(() => result.current.handleSubmit(submitEvent()));
    act(() => result.current.backToPassword());
    expect(result.current.challenge).toBeNull();

    act(() => result.current.toggleShowPassword());
    expect(result.current.showPassword).toBe(true);
  });
});

describe("useInviteForm", () => {
  const strong = "a long enough password";

  it("checks the password here before calling the API", async () => {
    const { result } = renderHook(() => useInviteForm("tok"));
    act(() => result.current.setPassword("short"));
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.fieldErrors).toEqual({ password: "Use at least 12 characters." });

    act(() => {
      result.current.setPassword(strong);
      result.current.setConfirm("different");
    });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.fieldErrors).toEqual({ confirm: "The two passwords don't match." });
    expect(acceptInvite).not.toHaveBeenCalled();
  });

  it("sets the password, shows the authenticator setup, then signs in with the first code", async () => {
    jest.mocked(acceptInvite).mockResolvedValue({ ok: true, data: makeSetup() });
    jest.mocked(verifyCode).mockResolvedValue({ ok: true, data: makeAdmin() });
    const { result } = renderHook(() => useInviteForm("tok"));
    act(() => {
      result.current.setPassword(strong);
      result.current.setConfirm(strong);
    });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(acceptInvite).toHaveBeenCalledWith("tok", strong);
    expect(result.current.setup).toEqual(makeSetup());
    expect(result.current.password).toBe("");

    await act(() => result.current.submitCode("492013"));
    expect(verifyCode).toHaveBeenCalledWith("chl_setup", "492013");
    expect(result.current.done).toBe(true);
    expect(router.replace).toHaveBeenCalledWith("/");
  });

  it("shows the API's errors", async () => {
    const { result } = renderHook(() => useInviteForm("tok"));
    act(() => {
      result.current.setPassword(strong);
      result.current.setConfirm(strong);
    });
    jest.mocked(acceptInvite).mockResolvedValueOnce({ ok: false, error: makeApiError({ fields: { password: "Breached." } }) });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.fieldErrors).toEqual({ password: "Breached." });

    jest.mocked(acceptInvite).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "This invite has expired." }) });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.error).toBe("This invite has expired.");
  });

  it("explains wrong first codes", async () => {
    jest.mocked(acceptInvite).mockResolvedValue({ ok: true, data: makeSetup() });
    const { result } = renderHook(() => useInviteForm("tok"));
    await act(() => result.current.submitCode("123456"));
    expect(verifyCode).not.toHaveBeenCalled();

    act(() => {
      result.current.setPassword(strong);
      result.current.setConfirm(strong);
      result.current.toggleShowPassword();
    });
    await act(() => result.current.handleSubmit(submitEvent()));

    jest.mocked(verifyCode).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Wrong code." }) });
    await act(() => result.current.submitCode("000000"));
    expect(result.current.codeError).toBe("Wrong code.");

    jest.mocked(verifyCode).mockResolvedValueOnce({ ok: false, error: makeApiError({ fields: { code: "Six digits." } }) });
    await act(() => result.current.submitCode("1"));
    expect(result.current.codeError).toBe("Six digits.");

    jest.mocked(verifyCode).mockResolvedValueOnce({ ok: false, error: makeApiError({ restart: true }) });
    await act(() => result.current.submitCode("000000"));
    expect(result.current.codeError).toMatch(/Open the invite link again/);
  });
});

describe("useSignOut", () => {
  it("signs out, then opens sign-in", async () => {
    jest.mocked(signOut).mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useSignOut());
    await act(() => result.current.signOut());
    expect(signOut).toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith("/login");
    expect(router.refresh).toHaveBeenCalled();
  });
});
