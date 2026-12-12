import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TeamActions } from "@/components/investor-teams/TeamActions";
import { TeamHistory, TeamInvestments } from "@/components/investor-teams/TeamHistory";
import { TeamJoins } from "@/components/investor-teams/TeamJoins";
import { TeamMembers } from "@/components/investor-teams/TeamMembers";
import { InvestorHeaderSkeleton, RowsSkeleton } from "@/components/investors/InvestorSkeletons";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ButtonLink, ErrorState, Facts, LocalTime, Notice, Panel, StatGrid, StatTile, StatusBadge } from "@/components/ui";
import { getTeam, getTeamEvents } from "@/lib/api/investor-team-data";
import { handle, teamStatus, visibilityLabel } from "@/lib/investor-teams/labels";
import { can } from "@/lib/permissions";
import { formatCents, formatDate } from "@/lib/utils/format";
import type { StaffUser } from "@/types/auth";

export const metadata: Metadata = { title: "Investor team" };

const back = { href: "/investor-teams", label: "Investor teams" };

/** One team for an admin: who is in it, who wants in, what they invest, what happened, and the buttons to fix it. */
export default function InvestorTeamPage({ params, searchParams }: PageProps<"/investor-teams/[id]">) {
  return (
    <ConsolePage>
      <SignedIn
        area="admin"
        permission="investor.read"
        fallback={
          <>
            <InvestorHeaderSkeleton />
            <div className="mt-6">
              <RowsSkeleton />
            </div>
          </>
        }
      >
        {({ user }) => <Team params={params} searchParams={searchParams} user={user} />}
      </SignedIn>
    </ConsolePage>
  );
}

async function Team({ params, searchParams, user }: Pick<PageProps<"/investor-teams/[id]">, "params" | "searchParams"> & { user: StaffUser }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const cursor = typeof query.cursor === "string" ? query.cursor.slice(0, 100) : null;
  const [res, events] = await Promise.all([getTeam(id), getTeamEvents(id, cursor)]);
  if (!res.ok && res.status === 404) notFound();
  if (!res.ok) {
    return (
      <>
        <PageHeader title="Investor team" back={back} />
        <div className="mt-6">
          <ErrorState title="This team didn't load" message={res.error.message} />
        </div>
      </>
    );
  }

  const t = res.data;
  const status = teamStatus(t.status);
  const moderators = t.members.filter((m) => m.role === "moderator").length;
  const canEdit = t.status === "active" && can(user, "investor.edit");
  const here = `/investor-teams/${encodeURIComponent(t.id)}`;

  return (
    <>
      <PageHeader
        title={t.name}
        back={back}
        avatar={{ name: t.name, imageUrl: t.logoUrl }}
        meta={
          <>
            <span>@{t.slug}</span>
            {t.leader && <span>Led by {handle(t.leader)}</span>}
            <span>Started {formatDate(t.createdAt)}</span>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          </>
        }
      />
      <StatGrid className="mt-6">
        <StatTile label="Members" value={t.memberCount} hint={`${moderators} of ${t.moderatorLimit} moderators`} icon="users" tone="green" />
        <StatTile label="Invested now" value={formatCents(t.investedNowCents)} hint="By members here now" icon="chart" />
        <StatTile label="Wants to join" value={t.waitingRequests} hint="Requests not answered" icon="clock" tone={t.waitingRequests ? "caution" : "navy"} />
        <StatTile label="Invites out" value={t.openInvites} hint="Not accepted yet" icon="mail" />
      </StatGrid>

      <div className="mt-6 flex flex-col gap-6">
        {t.closedAt && (
          <Notice tone="info">
            This team closed on <LocalTime iso={t.closedAt} />. Its history is kept.
          </Notice>
        )}
        {canEdit && <TeamActions team={t} />}

        <section aria-labelledby="team-members">
          <h2 id="team-members" className="mb-4 text-lg font-bold">
            Members
          </h2>
          <TeamMembers teamId={t.id} members={t.members} canEdit={canEdit} />
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-6">
            {t.status === "active" && (
              <>
                <Panel title="Waiting to join">
                  <TeamJoins teamId={t.id} joins={t.open} canEdit={canEdit} />
                </Panel>
                <Panel title="Latest investments by members">
                  <TeamInvestments rows={t.recentInvestments} />
                </Panel>
              </>
            )}
            <Panel title="About">
              <Facts
                items={[
                  { label: "Description", value: t.description || "—" },
                  { label: "Join link", value: `/t/${t.slug}` },
                  { label: "Member list seen by", value: visibilityLabel(t.memberVisibility) },
                  { label: "Team id", value: <span className="tabular">{t.id}</span> },
                ]}
              />
            </Panel>
          </div>
          <Panel title="Activity">
            {events.ok ? (
              <div className="flex flex-col gap-5">
                <TeamHistory events={events.data.data} />
                <div className="flex gap-2">
                  {cursor && <ButtonLink href={here}>Newest</ButtonLink>}
                  {events.data.nextCursor && <ButtonLink href={`${here}?cursor=${encodeURIComponent(events.data.nextCursor)}`}>Older</ButtonLink>}
                </div>
              </div>
            ) : (
              <ErrorState title="Activity didn't load" message={events.error.message} />
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
