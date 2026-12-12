import type { Metadata } from "next";
import { AdminList } from "@/components/admins/AdminList";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter } from "@/components/tables/ListToolbar";
import { StatusTabs } from "@/components/tables/StatusTabs";
import { ErrorState, StatGrid, StatTile } from "@/components/ui";
import { ADMIN_QUERY, ADMIN_STATUSES } from "@/lib/admins/labels";
import { getAdmins } from "@/lib/api/admin-data";
import { countTotals } from "@/lib/tables/counts";
import { parseListQuery } from "@/lib/tables/query";

export const metadata: Metadata = { title: "Admins" };

const PATH = "/admins";

/**
 * Who runs the platform (plan section 6, "Admins"; A10 to A13). Admins are
 * invited, never sign up; an admin can't suspend themself or the last one.
 */
export default function AdminsPage({ searchParams }: PageProps<"/admins">) {
  return <SignedIn area="admin" permission="admin.manage">{({ user }) => <Admins selfId={user.id} searchParams={searchParams} />}</SignedIn>;
}

async function Admins({ selfId, searchParams }: { selfId: string; searchParams: PageProps<"/admins">["searchParams"] }) {
  const query = parseListQuery(await searchParams, ADMIN_QUERY);
  const [res, n] = await Promise.all([
    getAdmins(query),
    countTotals(getAdmins, { all: {}, active: { status: "active" }, invited: { status: "invited" }, suspended: { status: "suspended" } }),
  ]);
  const tabs = [{ value: null, label: "All" }, ...ADMIN_STATUSES];

  return (
    <ConsolePage>
      <PageHeader title="Admins" meta="Invite, suspend and reset two-step sign-in. Each change asks for your code and is written to the audit log." />
      <StatGrid className="mt-6">
        <StatTile label="All admins" value={n.all} hint="Everyone with an admin account" icon="shield" href={PATH} current={query.status === null} />
        <StatTile label="Active" value={n.active} hint="Can sign in now" icon="check" tone="green" href="/admins?status=active" current={query.status === "active"} />
        <StatTile label="Invited" value={n.invited} hint="Haven't accepted yet" icon="mail" tone="caution" href="/admins?status=invited" current={query.status === "invited"} />
        <StatTile label="Suspended" value={n.suspended} hint="Can't sign in" icon="lock" tone="danger" href="/admins?status=suspended" current={query.status === "suspended"} />
      </StatGrid>
      <div className="mt-6">
        <StatusTabs pathname={PATH} query={query} statuses={tabs} counts={{ "": n.all, ...n }} />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <AdminList admins={res.data.data} selfId={selfId} filtered={query.status !== null} />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Admins didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}

