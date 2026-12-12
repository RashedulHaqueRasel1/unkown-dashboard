import type { BadgeTone } from "@/components/ui";
import type { InvestorTeamRole, MemberChange, MemberVisibility, TeamEvent, TeamMemberAdmin, TeamPerson, TeamStatus } from "@/types/investor-teams";

/** Words and badge colours for investor teams. */

export const TEAM_STATUSES: { value: TeamStatus; label: string; tone: BadgeTone }[] = [
  { value: "active", label: "Open", tone: "live" },
  { value: "closed", label: "Closed", tone: "neutral" },
];
export const teamStatus = (status: TeamStatus) => TEAM_STATUSES.find((s) => s.value === status) ?? TEAM_STATUSES[0];

export const TEAM_SORTS = [
  { value: "-createdAt", label: "Newest first" },
  { value: "-memberCount", label: "Most members" },
  { value: "-investedNowCents", label: "Most invested now" },
  { value: "name", label: "Name A to Z" },
];

export const VISIBILITIES: { value: MemberVisibility; label: string }[] = [
  { value: "public", label: "Everyone" },
  { value: "members", label: "Members only" },
  { value: "private", label: "Leader and moderators only" },
];
export const visibilityLabel = (v: MemberVisibility) => VISIBILITIES.find((x) => x.value === v)?.label ?? v;

const ROLES: Record<InvestorTeamRole, { label: string; tone: BadgeTone }> = {
  leader: { label: "Leader", tone: "live" },
  moderator: { label: "Moderator", tone: "success" },
  member: { label: "Member", tone: "neutral" },
};
export const roleBadge = (role: InvestorTeamRole) => ROLES[role];

export const handle = (p: TeamPerson) => `@${p.username}`;

/** What an admin can do to this member, each with what happens next. */
export function memberChanges(m: Pick<TeamMemberAdmin, "role" | "status">): { value: MemberChange; label: string; effect: string }[] {
  const remove = {
    value: "remove" as const,
    label: "Remove from the team",
    effect:
      m.role === "leader"
        ? "They leave the team and are told. The longest-serving moderator leads next, or else the oldest member."
        : "They leave the team and are told. Their money and investments don't change, and they can join another team.",
  };
  if (m.role === "leader") return [remove];
  return [
    ...(m.status === "active" ? [{ value: "leader" as const, label: "Make them the leader", effect: "The leader now becomes a member. Everyone in the team is told." }] : []),
    m.role === "moderator"
      ? { value: "member" as const, label: "Make them a member", effect: "They can't invite people or answer join requests any more. They are told." }
      : { value: "moderator" as const, label: "Make them a moderator", effect: "They can invite people, answer join requests and remove members. They are told." },
    remove,
  ];
}

const FIELDS: Record<string, string> = { name: "name", slug: "username", description: "description", memberVisibility: "member privacy", logo: "logo" };

/** One line of a team's history, in words. */
export function eventText(e: TeamEvent): string {
  const who = e.investor ? handle(e.investor) : "Someone";
  switch (e.type) {
    case "created":
      return `${who} started the team`;
    case "joined":
      return `${who} joined`;
    case "left":
      return `${who} left`;
    case "removed":
      return `${who} was removed`;
    case "role_changed":
      return `${who} became a ${e.role === "moderator" ? "moderator" : "member"}`;
    case "leader_changed":
      return e.previousLeader ? `${who} became the leader after ${handle(e.previousLeader)}` : `${who} became the leader`;
    case "updated":
      return e.fields.length ? `Changed the ${e.fields.map((f) => FIELDS[f] ?? f).join(", ")}` : "Changed the team's details";
    case "closed":
      return "The team closed";
    default:
      return e.type.replace(/_/g, " ");
  }
}

/** "by Arif (admin)", "approved by @karim", "automatically"; nothing when they did it themselves. */
export function eventBy(e: TeamEvent): string | null {
  if (e.actor.kind === "system") return "automatically";
  if (e.actor.kind === "investor" && e.actor.id === e.investor?.id) return null;
  const name = e.actor.kind === "admin" ? `${e.actor.name} (admin)` : `@${e.actor.name}`;
  return e.type === "joined" ? `approved by ${name}` : `by ${name}`;
}
