import { actor, auditEntry } from "@/lib/api/schemas/audit";
import { authenticatorSetup, invite, loginChallenge, staffSession, staffUser, stepUpGrant } from "@/lib/api/schemas/auth";
import { makeAdmin, makeAuditEntry, makeChallenge, makeCompanyUser, makeInvite, makeSession, makeSetup } from "@/test/factories";

describe("auth decoders", () => {
  it("decode the documented shapes as they are", () => {
    expect(staffUser(makeAdmin())).toEqual({ ok: true, value: makeAdmin() });
    expect(staffUser(makeCompanyUser())).toEqual({ ok: true, value: makeCompanyUser() });
    expect(loginChallenge(makeChallenge())).toEqual({ ok: true, value: makeChallenge() });
    expect(staffSession(makeSession())).toEqual({ ok: true, value: makeSession() });
    expect(invite(makeInvite())).toEqual({ ok: true, value: makeInvite() });
    expect(invite(makeInvite({ kind: "admin", companyRole: null, companyName: null, invitedBy: null }))).toMatchObject({ ok: true, value: { invitedBy: null } });
    expect(authenticatorSetup(makeSetup())).toEqual({ ok: true, value: makeSetup() });
    expect(stepUpGrant({ stepUpToken: "stp_1", expiresAt: "2026-12-01T15:22:00Z" })).toMatchObject({ ok: true });
  });

  it("treats an unknown environment as test, so the warning bar shows", () => {
    const res = staffUser({ ...makeAdmin(), environment: "staging" });
    expect(res).toMatchObject({ ok: true, value: { environment: "test" } });
  });

  it("rejects a user without a kind it knows, naming the field", () => {
    expect(staffUser({ ...makeAdmin(), kind: "investor" })).toMatchObject({ ok: false, path: "$.kind" });
    expect(staffSession({ ...makeSession(), user: { ...makeAdmin(), permissions: null } })).toMatchObject({ ok: false, path: "$.user.permissions" });
  });
});

describe("audit decoders", () => {
  it("decode an entry, keeping any JSON in before and after", () => {
    const entry = makeAuditEntry({ changes: [{ field: "limits", before: { max: 1 }, after: null }] });
    expect(auditEntry(entry)).toEqual({ ok: true, value: entry });
    // No label: the id stands in.
    expect(auditEntry({ ...entry, entity: { ...entry.entity, label: null } })).toMatchObject({ ok: true, value: { entity: { label: entry.entity.id } } });
  });

  it("decode a system actor with nobody on behalf", () => {
    expect(actor({ kind: "system", id: "payout_job", name: "System", onBehalfOf: null })).toMatchObject({ ok: true });
    expect(actor({ kind: "robot", id: "x", name: "x", onBehalfOf: null })).toMatchObject({ ok: false, path: "$.kind" });
  });
});
