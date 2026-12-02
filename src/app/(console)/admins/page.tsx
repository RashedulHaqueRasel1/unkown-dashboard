import type { Metadata } from "next";
import Link from "next/link";
import { AdminList } from "@/components/admins/AdminList";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter } from "@/components/tables/ListToolbar";
import { ErrorState } from "@/components/ui";
import { ADMIN_QUERY, ADMIN_STATUSES } from "@/lib/admins/labels";
import { getAdmins } from "@/lib/api/admin-data";
import { listHref, parseListQuery } from "@/lib/tables/query";
import { cn } from "@/lib/utils/cn";
import type { ListQuery } from "@/types/shared";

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
  const res = await getAdmins(query);

  return (
    <ConsolePage>
      <PageHeader title="Admins" meta="Invite, suspend and reset two-step sign-in. Each change asks for your code and is written to the audit log." />
      <StatusTabs query={query} />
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

/** A10 filters by status only, so the list has tabs and no search. */
function StatusTabs({ query }: { query: ListQuery }) {
  const tabs = [{ value: null, label: "All" }, ...ADMIN_STATUSES];
  return (
    <nav aria-label="Filter by status" className="-mx-1 mt-6 overflow-x-auto">
      <ul className="flex gap-1 px-1">
        {tabs.map((t) => (
          <li key={t.label}>
            <Link
              href={listHref(PATH, query, { status: t.value })}
              aria-current={query.status === t.value ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full px-4 text-sm whitespace-nowrap transition-colors",
                query.status === t.value ? "bg-pine-900 font-semibold text-white" : "text-ink-500 hover:bg-sand-100 hover:text-ink-900",
              )}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
