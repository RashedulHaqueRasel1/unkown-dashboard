/** @jest-environment jsdom */
import { answerTeamJoin, changeTeamMember, closeTeam, editTeam, inviteToTeam, removeTeamLogo } from "@/actions/investor-teams/investor-teams";
import { useTeamActions, useTeamJoins, useTeamMembers } from "@/hooks/investor-teams/useInvestorTeam";
import { makeApiError, makeTeam } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/investor-teams/investor-teams", () => ({
  editTeam: jest.fn(),
  inviteToTeam: jest.fn(),
  removeTeamLogo: jest.fn(),
  closeTeam: jest.fn(),
  changeTeamMember: jest.fn(),
  answerTeamJoin: jest.fn(),
}));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));
const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const team = makeTeam();
const ok = { ok: true as const, data: team };
beforeEach(() => jest.clearAllMocks());

describe("useTeamActions", () => {
  it("edits only what changed, refreshes, and clears the message on the next dialog", async () => {
    jest.mocked(editTeam).mockResolvedValue(ok);
    const { result } = renderHook(() => useTeamActions(team));
    act(() => result.current.edit.open());
    act(() => result.current.edit.setValue("name", "New name"));
    act(() => result.current.edit.setValue("reason", "Asked."));
    await act(() => result.current.edit.submit());
    expect(editTeam).toHaveBeenCalledWith(team.id, { name: "New name" }, "Asked.");
    expect(result.current.notice).toMatch(/Saved/);
    expect(router.refresh).toHaveBeenCalled();
    act(() => result.current.invite.open());
    expect(result.current.notice).toBeNull();
  });

  it("invites, removes the logo, and asks for a code to close", async () => {
    jest.mocked(inviteToTeam).mockResolvedValue(ok);
    jest.mocked(removeTeamLogo).mockResolvedValue(ok);
    jest.mocked(closeTeam).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "step_up_required", status: 403 }) });
    const { result } = renderHook(() => useTeamActions(team));
    act(() => result.current.invite.open());
    act(() => result.current.invite.setValue("username", "nila"));
    await act(() => result.current.invite.submit());
    expect(inviteToTeam).toHaveBeenCalledWith(team.id, "nila", "");
    expect(result.current.notice).toMatch(/Invited/);
    act(() => result.current.logo.open());
    await act(() => result.current.logo.submit());
    expect(result.current.notice).toMatch(/Logo removed/);
    act(() => result.current.close.open());
    await act(() => result.current.close.submit());
    expect(result.current.close.askingCode).toBe(true);
    act(() => result.current.close.open());
    jest.mocked(closeTeam).mockResolvedValueOnce(ok);
    await act(() => result.current.close.submit());
    expect(result.current.notice).toMatch(/closed/);
  });
});

describe("useTeamMembers", () => {
  it("changes the chosen member; a refusal stays in the dialog", async () => {
    const { result } = renderHook(() => useTeamMembers("t_1"));
    act(() => result.current.manage(team.members[0]));
    expect(result.current.isOpen).toBe(true);
    act(() => result.current.setValue("change", "remove"));
    jest.mocked(changeTeamMember).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "no_one_to_lead", message: "Close the team instead." }) });
    await act(() => result.current.submit());
    expect(changeTeamMember).toHaveBeenCalledWith("t_1", team.members[0].id, "remove", "");
    expect(result.current.error).toBe("Close the team instead.");
    jest.mocked(changeTeamMember).mockResolvedValueOnce(ok);
    await act(() => result.current.submit());
    expect(result.current.isOpen).toBe(false);
    expect(result.current.notice).toBe("Done. @amina90 was told.");
  });
});

describe("useTeamJoins", () => {
  it.each([
    ["approve", /in the team/],
    ["reject", /declined/],
    ["cancel", /taken back/],
  ] as const)("%s", async (answer, said) => {
    jest.mocked(answerTeamJoin).mockResolvedValue(ok);
    const { result } = renderHook(() => useTeamJoins("t_1"));
    act(() => result.current.ask(team.open[0], answer));
    act(() => result.current.form.setValue("reason", "x"));
    await act(() => result.current.form.submit());
    expect(answerTeamJoin).toHaveBeenCalledWith("t_1", team.open[0].id, answer, "x");
    expect(result.current.notice).toMatch(said);
  });
});
