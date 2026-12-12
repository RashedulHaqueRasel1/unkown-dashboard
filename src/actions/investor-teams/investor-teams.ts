"use server";

import { invalid } from "@/lib/api/errors";
import { teamAdmin } from "@/lib/api/schemas/investor-teams";
import { apiWrite, reasonError } from "@/lib/api/write";
import { teamEditErrors, usernameError } from "@/lib/investor-teams/form";
import { isToken } from "@/lib/utils/validation";
import type { JoinAnswer, MemberChange, TeamAdmin, TeamChanges } from "@/types/investor-teams";
import type { ActionResult } from "@/types/shared";

/** What an admin can change in an investor team. Every change needs a reason and is in the audit log. */

type Result = Promise<ActionResult<TeamAdmin>>;

const path = (id: string) => `/admin/teams/${encodeURIComponent(id)}`;
const gone = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This team no longer exists.", status: 404 } });

/** The field errors with the reason's, or null when all is well. */
function refuse(reason: unknown, fields: Record<string, string | null> = {}): ActionResult<never> | null {
  const all = Object.fromEntries(Object.entries({ ...fields, reason: reasonError(reason) }).filter((e): e is [string, string] => Boolean(e[1])));
  return Object.keys(all).length ? { ok: false, error: invalid(all) } : null;
}

export async function editTeam(id: string, changes: TeamChanges, reason: string): Result {
  if (!isToken(id)) return gone();
  if (!Object.keys(changes ?? {}).length) return { ok: false, error: { code: "validation_failed", message: "Nothing has changed yet." } };
  return refuse(reason, teamEditErrors(changes)) ?? apiWrite(path(id), "PATCH", { ...changes, reason: reason.trim() }, teamAdmin);
}

export async function removeTeamLogo(id: string, reason: string): Result {
  if (!isToken(id)) return gone();
  return refuse(reason) ?? apiWrite(`${path(id)}/remove-logo`, "POST", { reason: reason.trim() }, teamAdmin);
}

/** Everyone leaves and it can't open again, so it asks for a code. */
export async function closeTeam(id: string, reason: string): Result {
  if (!isToken(id)) return gone();
  return refuse(reason) ?? apiWrite(`${path(id)}/close`, "POST", { reason: reason.trim() }, teamAdmin, { stepUp: true });
}

/** The investor gets an invite for 24 hours and decides. */
export async function inviteToTeam(id: string, username: string, reason: string): Result {
  if (!isToken(id)) return gone();
  return refuse(reason, { username: usernameError(username) }) ?? apiWrite(`${path(id)}/invites`, "POST", { username: username.trim(), reason: reason.trim() }, teamAdmin);
}

const MEMBER_STEPS: Record<MemberChange, { to: string; data?: object }> = {
  moderator: { to: "role", data: { role: "moderator" } },
  member: { to: "role", data: { role: "member" } },
  leader: { to: "make-leader" },
  remove: { to: "remove" },
};

export async function changeTeamMember(id: string, investorId: string, change: MemberChange | "", reason: string): Result {
  if (!isToken(id) || !isToken(investorId)) return gone();
  const step = change && Object.hasOwn(MEMBER_STEPS, change) ? MEMBER_STEPS[change] : null;
  const bad = refuse(reason, { change: step ? null : "Choose what to do." });
  if (bad || !step) return bad ?? gone();
  return apiWrite(`${path(id)}/members/${encodeURIComponent(investorId)}/${step.to}`, "POST", { ...step.data, reason: reason.trim() }, teamAdmin);
}

export async function answerTeamJoin(id: string, joinId: string, answer: JoinAnswer, reason: string): Result {
  if (!isToken(id) || !isToken(joinId) || !["approve", "reject", "cancel"].includes(answer)) return gone();
  return refuse(reason) ?? apiWrite(`${path(id)}/requests/${encodeURIComponent(joinId)}/${answer}`, "POST", { reason: reason.trim() }, teamAdmin);
}
