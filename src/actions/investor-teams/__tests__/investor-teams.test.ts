import { answerTeamJoin, changeTeamMember, closeTeam, editTeam, inviteToTeam, removeTeamLogo } from "@/actions/investor-teams/investor-teams";
import { getTeam, getTeamEvents, getTeamSummary, getTeams } from "@/lib/api/investor-team-data";
import { countQuery } from "@/lib/tables/counts";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeTeam } from "@/test/factories";
import type { JoinAnswer, MemberChange } from "@/types/investor-teams";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const gone = { ok: false, error: { code: "not_found" } };

describe("investor team actions", () => {
  useApiMock();

  it("edits only with a change and a reason", async () => {
    apiMock.succeedsWith(makeTeam());
    await expect(editTeam("t 1", { name: "Tigers" }, " Asked. ")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/teams/t%201", method: "PATCH", data: { name: "Tigers", reason: "Asked." } });
    await expect(editTeam("t_1", {}, "x")).resolves.toMatchObject({ error: { message: "Nothing has changed yet." } });
    await expect(editTeam("t_1", { name: "x" }, "")).resolves.toMatchObject({ error: { fields: { name: expect.any(String), reason: expect.any(String) } } });
    await expect(editTeam("", { name: "Tigers" }, "x")).resolves.toMatchObject(gone);
    expect(apiMock.callCount()).toBe(1);
  });

  it("removes the logo, invites, and closes with a code", async () => {
    apiMock.succeedsWith(makeTeam());
    await removeTeamLogo("t_1", "Rude picture.");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/teams/t_1/remove-logo", method: "POST" });
    await inviteToTeam("t_1", " @nila ", "Asked.");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/teams/t_1/invites", data: { username: "@nila", reason: "Asked." } });
    await closeTeam("t_1", "Broke the rules.");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/teams/t_1/close", stepUpToken: "stp_1" });
    const calls = apiMock.callCount();
    await expect(inviteToTeam("t_1", "", "")).resolves.toMatchObject({ error: { fields: { username: expect.any(String), reason: expect.any(String) } } });
    await expect(closeTeam("t_1", " ")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(removeTeamLogo("t_1", "")).resolves.toMatchObject({ ok: false });
    for (const res of [removeTeamLogo("", "x"), inviteToTeam("", "nila", "x"), closeTeam("", "x")]) await expect(res).resolves.toMatchObject(gone);
    expect(apiMock.callCount()).toBe(calls);
  });

  it("changes a member", async () => {
    apiMock.succeedsWith(makeTeam());
    await changeTeamMember("t_1", "u_2", "moderator", "Helps.");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/teams/t_1/members/u_2/role", data: { role: "moderator", reason: "Helps." } });
    await changeTeamMember("t_1", "u_2", "member", "x");
    expect(apiMock.lastCall()).toMatchObject({ data: { role: "member" } });
    await changeTeamMember("t_1", "u_2", "leader", "x");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/teams/t_1/members/u_2/make-leader", data: { reason: "x" } });
    await changeTeamMember("t_1", "u_2", "remove", "x");
    expect(apiMock.lastCall().endpoint).toBe("/admin/teams/t_1/members/u_2/remove");
    await expect(changeTeamMember("t_1", "u_2", "", "x")).resolves.toMatchObject({ error: { fields: { change: expect.any(String) } } });
    await expect(changeTeamMember("t_1", "u_2", "toString" as MemberChange, "x")).resolves.toMatchObject({ ok: false });
    await expect(changeTeamMember("t_1", "", "remove", "x")).resolves.toMatchObject(gone);
    expect(apiMock.callCount()).toBe(4);
  });

  it("answers a request", async () => {
    apiMock.succeedsWith(makeTeam());
    for (const answer of ["approve", "reject", "cancel"] as const) {
      await answerTeamJoin("t_1", "j_1", answer, "x");
      expect(apiMock.lastCall().endpoint).toBe(`/admin/teams/t_1/requests/j_1/${answer}`);
    }
    await expect(answerTeamJoin("t_1", "j_1", "approve", "")).resolves.toMatchObject({ ok: false });
    await expect(answerTeamJoin("t_1", "j_1", "nope" as JoinAnswer, "x")).resolves.toMatchObject(gone);
    expect(apiMock.callCount()).toBe(3);
  });
});

describe("investor team reads", () => {
  useApiMock();

  it("reads the list, the figures, one team and its history", async () => {
    apiMock.succeedsWith({ data: [makeTeam()], nextCursor: null, total: 1 });
    await expect(getTeams(countQuery({ status: "active" }))).resolves.toMatchObject({ ok: true, data: { total: 1 } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/teams?status=active&limit=1");
    apiMock.succeedsWith({ activeTeams: 2, members: 5, waitingRequests: 1, currency: "USD", investedNowCents: 100 });
    await expect(getTeamSummary()).resolves.toMatchObject({ data: { members: 5 } });
    apiMock.succeedsWith(makeTeam());
    await expect(getTeam("t_1")).resolves.toMatchObject({ data: { members: [{ username: "amina90" }] } });
    apiMock.succeedsWith({ data: [{ id: "e", type: "closed", at: "2026-12-11T00:00:00Z", investor: null, actor: { kind: "system", id: "system", name: "System" }, role: null, fields: [], previousLeader: null }], nextCursor: null });
    await expect(getTeamEvents("t_1", "abc")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall().endpoint).toBe("/admin/teams/t_1/events?limit=15&cursor=abc");
    apiMock.succeedsWith({ id: "t_1" });
    await expect(getTeam("t_2")).resolves.toMatchObject({ ok: false });
  });
});
