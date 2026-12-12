import { array, integer, isoDateTime, nullable, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import type { TeamAdmin, TeamEvent, TeamInvestment, TeamJoin, TeamMemberAdmin, TeamPerson, TeamRow, TeamSummary } from "@/types/investor-teams";

/** Decoders for the admin's investor team endpoints (/admin/teams). */

const person: Decoder<TeamPerson> = object({ id: string, username: string, fullName: string });

const rowShape = {
  id: string,
  name: string,
  slug: string,
  logoUrl: nullable(string),
  status: oneOf(["active", "closed"] as const),
  memberCount: integer,
  leader: nullable(person),
  waitingRequests: integer,
  openInvites: integer,
  currency: withDefault(string, "USD"),
  investedNowCents: integer,
  createdAt: isoDateTime,
  closedAt: nullable(isoDateTime),
  lastEventAt: nullable(isoDateTime),
};

export const teamRow: Decoder<TeamRow> = object(rowShape);

export const teamSummary: Decoder<TeamSummary> = object({
  activeTeams: integer,
  members: integer,
  waitingRequests: integer,
  currency: withDefault(string, "USD"),
  investedNowCents: integer,
});

const member: Decoder<TeamMemberAdmin> = object({
  id: string,
  username: string,
  fullName: string,
  role: oneOf(["leader", "moderator", "member"] as const),
  status: oneOf(["active", "frozen", "closed"] as const),
  joinedAt: isoDateTime,
  lastSeenAt: nullable(isoDateTime),
  investedNowCents: integer,
  runningCount: integer,
  investedTotalCents: integer,
});

const join: Decoder<TeamJoin> = object({ id: string, kind: oneOf(["request", "invite"] as const), investor: person, createdAt: isoDateTime, expiresAt: isoDateTime });

const investment: Decoder<TeamInvestment> = object({
  id: string,
  investor: person,
  productName: string,
  plan: oneOf(["high_risk", "low_risk"] as const),
  status: oneOf(["active", "calculating", "paid_out", "cancelled"] as const, "calculating"),
  amountCents: integer,
  createdAt: isoDateTime,
});

export const teamAdmin: Decoder<TeamAdmin> = object({
  ...rowShape,
  description: string,
  memberVisibility: oneOf(["public", "members", "private"] as const),
  moderatorLimit: integer,
  members: array(member),
  open: array(join),
  recentInvestments: array(investment),
});

export const teamEvent: Decoder<TeamEvent> = object({
  id: string,
  type: string,
  at: isoDateTime,
  investor: nullable(person),
  actor: object({ kind: oneOf(["admin", "investor", "system"] as const), id: string, name: string }),
  role: nullable(string),
  fields: array(string),
  previousLeader: nullable(person),
});
