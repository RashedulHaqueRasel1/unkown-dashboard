/** @jest-environment jsdom */
import { inviteAdmin, resetStaffTwoFactor, setAdminSuspended } from "@/actions/admins/admins";
import { confirmStepUp } from "@/actions/auth/step-up";
import { useAdmins, useTwoFactorReset } from "@/hooks/admins/useAdmins";
import { makeAdmin, makeApiError } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/admins/admins", () => ({ inviteAdmin: jest.fn(), setAdminSuspended: jest.fn(), resetStaffTwoFactor: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const stepUp = { ok: false as const, error: makeApiError({ code: "step_up_required", status: 403 }) };
const nabila = { id: "stf_2", name: "Nabila", status: "active" as const };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useAdmins", () => {
  it("invites after a code, then says where the invite went", async () => {
    jest.mocked(inviteAdmin).mockResolvedValueOnce(stepUp).mockResolvedValue(ok({ email: "nabila@example.com", name: "Nabila", expiresAt: "2026-12-10T09:00:00Z" }));
    const { result } = renderHook(() => useAdmins());
    act(() => result.current.invite.open());
    act(() => result.current.invite.setValue("name", "Nabila"));
    act(() => result.current.invite.setValue("email", "nabila@example.com"));
    await act(() => result.current.invite.submit());
    expect(result.current.invite.askingCode).toBe(true);
    act(() => result.current.invite.setCode("123456"));
    await act(() => result.current.invite.submit());
    expect(inviteAdmin).toHaveBeenLastCalledWith({ name: "Nabila", email: "nabila@example.com" });
    expect(result.current.notice).toBe("Invite sent to nabila@example.com. It lasts 7 days.");
    expect(router.refresh).toHaveBeenCalled();
    act(() => result.current.invite.open());
    expect(result.current.notice).toBeNull();
  });

  it("suspends an active admin and lets a suspended one back in", async () => {
    jest.mocked(setAdminSuspended).mockResolvedValue(ok(makeAdmin({ id: "stf_2" })));
    const { result } = renderHook(() => useAdmins());
    act(() => result.current.changeStatus(nabila));
    expect(result.current.suspending).toBe(true);
    act(() => result.current.status.setValue("reason", "Left."));
    await act(() => result.current.status.submit());
    expect(setAdminSuspended).toHaveBeenLastCalledWith("stf_2", true, "Left.");
    expect(result.current.notice).toBe("Nabila is suspended and signed out everywhere.");

    act(() => result.current.changeStatus({ ...nabila, status: "suspended" }));
    expect(result.current.notice).toBeNull();
    expect(result.current.suspending).toBe(false);
    act(() => result.current.status.setValue("reason", "Back."));
    await act(() => result.current.status.submit());
    expect(setAdminSuspended).toHaveBeenLastCalledWith("stf_2", false, "Back.");
    expect(result.current.notice).toBe("Nabila can sign in again.");
  });

  it("shows the API's refusal in the dialog", async () => {
    jest.mocked(setAdminSuspended).mockResolvedValue({ ok: false, error: makeApiError({ code: "last_admin", message: "The last active admin can't be suspended." }) });
    const { result } = renderHook(() => useAdmins());
    act(() => result.current.changeStatus(nabila));
    act(() => result.current.status.setValue("reason", "Test."));
    await act(() => result.current.status.submit());
    expect(result.current.status.error).toBe("The last active admin can't be suspended.");
    expect(result.current.notice).toBeNull();
  });

  it("resets two-step sign-in into the screen's one message", async () => {
    jest.mocked(resetStaffTwoFactor).mockResolvedValue(ok(null));
    const { result } = renderHook(() => useAdmins());
    act(() => result.current.resetFor(nabila));
    act(() => result.current.reset.form.setValue("reason", "Lost phone."));
    await act(() => result.current.reset.form.submit());
    expect(resetStaffTwoFactor).toHaveBeenCalledWith("stf_2", "Lost phone.");
    expect(result.current.notice).toMatch(/^Nabila must set up two-step sign-in again/);
    act(() => result.current.changeStatus(nabila));
    expect(result.current.notice).toBeNull();
  });

  it("does nothing without someone chosen", async () => {
    const { result } = renderHook(() => useAdmins());
    act(() => result.current.status.open());
    act(() => result.current.status.setValue("reason", "x"));
    await act(() => result.current.status.submit());
    expect(setAdminSuspended).not.toHaveBeenCalled();
    expect(result.current.status.error).toMatch(/Choose whose account/);
  });
});

describe("useTwoFactorReset", () => {
  it("keeps its own message on a screen without one", async () => {
    jest.mocked(resetStaffTwoFactor).mockResolvedValue(ok(null));
    const { result } = renderHook(() => useTwoFactorReset());
    act(() => result.current.openFor({ id: "stf_7", name: "Rahim", status: "active" }));
    expect(result.current.target?.name).toBe("Rahim");
    act(() => result.current.form.setValue("reason", "Lost phone."));
    await act(() => result.current.form.submit());
    expect(result.current.notice).toMatch(/^Rahim must set up/);
    expect(router.refresh).toHaveBeenCalled();
  });

  it("does nothing without someone chosen", async () => {
    const { result } = renderHook(() => useTwoFactorReset());
    act(() => result.current.form.open());
    act(() => result.current.form.setValue("reason", "x"));
    await act(() => result.current.form.submit());
    expect(resetStaffTwoFactor).not.toHaveBeenCalled();
  });
});
