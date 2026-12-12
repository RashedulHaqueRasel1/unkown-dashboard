import type { InvestorStatus } from "@/types/investors";
import type { InvestmentStatus } from "@/types/investments";

/** Investors' own teams (TEAM_FEATURE_PLAN.md in the backend), as an admin sees them. */

export type TeamStatus = "active" | "closed";
export type InvestorTeamRole = "leader" | "moderator" | "member";
/** Who sees the member list in the app: anyone, members, or the leader and moderators. */
export type MemberVisibility = "public" | "members" | "private";

export type TeamPerson = { id: string; username: string; fullName: string };

export type TeamRow = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  status: TeamStatus;
  memberCount: number;
  leader: TeamPerson | null;
  /** Join requests nobody has answered yet. */
  waitingRequests: number;
  openInvites: number;
  currency: string;
  /** Every member's running investments together. */
  investedNowCents: number;
  createdAt: string;
  closedAt: string | null;
  lastEventAt: string | null;
};

export type TeamSummary = { activeTeams: number; members: number; waitingRequests: number; currency: string; investedNowCents: number };

export type TeamMemberAdmin = TeamPerson & {
  role: InvestorTeamRole;
  status: InvestorStatus;
  joinedAt: string;
  lastSeenAt: string | null;
  investedNowCents: number;
  runningCount: number;
  /** Everything they ever invested, cancelled ones left out. */
  investedTotalCents: number;
};

/** A request from an investor, or an invite from the team; both end after 24 hours. */
export type TeamJoin = { id: string; kind: "request" | "invite"; investor: TeamPerson; createdAt: string; expiresAt: string };

export type TeamInvestment = { id: string; investor: TeamPerson; productName: string; plan: "high_risk" | "low_risk"; status: InvestmentStatus; amountCents: number; createdAt: string };

export type TeamAdmin = TeamRow & {
  description: string;
  memberVisibility: MemberVisibility;
  moderatorLimit: number;
  members: TeamMemberAdmin[];
  open: TeamJoin[];
  recentInvestments: TeamInvestment[];
};

export type TeamEvent = {
  id: string;
  /** created, joined, left, removed, role_changed, leader_changed, updated, closed */
  type: string;
  at: string;
  investor: TeamPerson | null;
  actor: { kind: "admin" | "investor" | "system"; id: string; name: string };
  role: string | null;
  fields: string[];
  previousLeader: TeamPerson | null;
};

export type TeamChanges = Partial<{ name: string; slug: string; description: string; memberVisibility: MemberVisibility }>;
/** What an admin can do to one member. */
export type MemberChange = "moderator" | "member" | "leader" | "remove";
/** approve and reject answer a request; cancel takes back an invite. */
export type JoinAnswer = "approve" | "reject" | "cancel";
