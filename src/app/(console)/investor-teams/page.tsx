import type { Metadata } from "next";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { Pagination } from "@/components/tables/Pagination";
import { SearchBar } from "@/components/tables/SearchBar";
import { StatusTabs } from "@/components/tables/StatusTabs";
import { DataTable, EmptyState, ErrorState, Icon, RowLead, StatGrid, StatTile, StatusBadge, type Column } from "@/components/ui";
import { getTeamSummary, getTeams } from "@/lib/api/investor-team-data";
import { TEAM_SORTS, TEAM_STATUSES, handle, teamStatus } from "@/lib/investor-teams/labels";
import { countQuery } from "@/lib/tables/counts";
import { listHref, parseListQuery } from "@/lib/tables/query";
import { formatCents, formatDate } from "@/lib/utils/format";
import type { TeamRow } from "@/types/investor-teams";

export const metadata: Metadata = { title: "Investor teams" };

const PATH = "/investor-teams";
const FILTERS = [{ key: "waiting", label: "Join requests", type: "select" as const, options: [{ value: "yes", label: "Someone is waiting" }] }];

/** Every team investors have started: who leads it, how many are in it, and what they have invested. */
export default function InvestorTeamsPage({ searchParams }: PageProps<"/investor-teams">) {
  return <SignedIn area="admin" permission="investor.read">{() => <Teams searchParams={searchParams} />}</SignedIn>;
}

async function Teams({ searchParams }: { searchParams: PageProps<"/investor-teams">["searchParams"] }) {
  const query = parseListQuery(await searchParams, {
    statuses: TEAM_STATUSES.map((s) => s.value),
    sorts: TEAM_SORTS.map((s) => s.value),
    filters: { waiting: ["yes"] },
  });
  const [res, summary] = await Promise.all([getTeams(query), getTeamSummary()]);
  const sum = summary.ok ? summary.data : null;
  const filtered = Boolean(query.q || query.status || query.filters?.waiting);

  const columns: Column<TeamRow>[] = [
    { key: "name", header: "Team", cell: (t) => <RowLead title={t.name} subtitle={`@${t.slug}`} imageUrl={t.logoUrl} /> },
    { key: "leader", header: "Leader", cell: (t) => (t.leader ? handle(t.leader) : "—") },
    { key: "members", header: "Members", cell: (t) => t.memberCount.toLocaleString("en"), numeric: true },
    { key: "invested", header: "Invested now", cell: (t) => <span className="font-semibold text-ink-900">{formatCents(t.investedNowCents)}</span>, numeric: true },
    { key: "waiting", header: "Waiting", cell: (t) => (t.waitingRequests ? <StatusBadge tone="caution">{`${t.waitingRequests} to join`}</StatusBadge> : <span className="text-ink-400">—</span>) },
    { key: "status", header: "Status", cell: (t) => <StatusBadge tone={teamStatus(t.status).tone}>{teamStatus(t.status).label}</StatusBadge> },
    {
      key: "created",
      header: "Started",
      hideOnPhone: true,
      cell: (t) => (
        <span className="flex flex-col">
          <span>{formatDate(t.createdAt)}</span>
          {t.lastEventAt && <span className="text-[13px] text-ink-400">Active {formatDate(t.lastEventAt)}</span>}
        </span>
      ),
    },
    { key: "open", header: "", className: "w-px", hideOnPhone: true, cell: () => <Icon name="chevronRight" className="size-4 text-ink-400" /> },
  ];

  return (
    <ConsolePage>
      <PageHeader title="Investor teams" meta="Teams investors started in the app. Open one to see its members and change it." />

      <StatGrid className="mt-6">
        <StatTile label="Open teams" value={sum?.activeTeams ?? null} hint="Each with one leader" icon="users" tone="green" href={listHref(PATH, countQuery({ limit: query.limit }), { status: "active" })} current={query.status === "active"} />
        <StatTile label="Investors in teams" value={sum?.members ?? null} hint="One team each" icon="user" />
        <StatTile label="Invested now" value={sum ? formatCents(sum.investedNowCents) : null} hint="By everyone in a team" icon="chart" />
        <StatTile label="Waiting to join" value={sum?.waitingRequests ?? null} hint="Requests not answered" icon="clock" tone={sum?.waitingRequests ? "caution" : "navy"} href={listHref(PATH, countQuery({ limit: query.limit }), { filters: { waiting: "yes" } })} current={query.filters?.waiting === "yes"} />
      </StatGrid>

      <div className="mt-8">
        <StatusTabs pathname={PATH} query={query} statuses={[{ value: null, label: "All" }, ...TEAM_STATUSES]} />
      </div>

      <div className="mt-5 flex flex-col gap-4">
        <SearchBar pathname={PATH} query={query} searchLabel="Team name, team username, or a member" filters={FILTERS} sorts={TEAM_SORTS} />
        {res.ok ? (
          <>
            <DataTable
              caption="Investor teams"
              columns={columns}
              rows={res.data.data}
              rowKey={(t) => t.id}
              href={(t) => `${PATH}/${encodeURIComponent(t.id)}`}
              empty={
                <EmptyState icon={filtered ? "search" : "users"} title={filtered ? "No teams match" : "No teams yet"}>
                  {filtered ? "Try another name, or clear the filters." : "Teams show here once an investor starts one in the app."}
                </EmptyState>
              }
            />
            <Pagination pathname={PATH} query={query} page={res.data} />
          </>
        ) : (
          <ErrorState title="Teams didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
