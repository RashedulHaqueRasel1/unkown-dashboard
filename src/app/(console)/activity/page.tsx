import type { Metadata } from "next";
import { AuditTable } from "@/components/audit/AuditTable";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFilters } from "@/components/tables/ListFilters";
import { ListFooter } from "@/components/tables/ListToolbar";
import { ButtonLink, EmptyState, ErrorState, Icon } from "@/components/ui";
import { getCompanyAuditLog } from "@/lib/api/audit-data";
import { AUDIT_QUERY, COMPANY_AUDIT_LIST_FILTERS, auditExportHref } from "@/lib/audit/query";
import { parseListQuery } from "@/lib/tables/query";

export const metadata: Metadata = { title: "Activity" };

const PATH = "/activity";

/**
 * The company's own audit log (flow F17, A15): every change to its data,
 * by its people and by admins, so it can tell the two apart.
 */
export default function ActivityPage({ searchParams }: PageProps<"/activity">) {
  return <SignedIn area="company" permission="company.audit.read">{() => <Activity searchParams={searchParams} />}</SignedIn>;
}

async function Activity({ searchParams }: { searchParams: PageProps<"/activity">["searchParams"] }) {
  const query = parseListQuery(await searchParams, AUDIT_QUERY);
  const res = await getCompanyAuditLog(query);
  const filtered = Object.keys(query.filters ?? {}).length > 0;

  return (
    <ConsolePage>
      <PageHeader
        title="Activity"
        meta="Every change to your company's data, by your team and by Unisonex's admins. Nobody can change or delete an entry."
        actions={
          <ButtonLink href={auditExportHref(PATH, query)}>
            <Icon name="arrowDown" className="size-[18px]" />
            Download CSV
          </ButtonLink>
        }
      />
      <div className="mt-6 flex flex-col gap-4">
        <ListFilters pathname={PATH} query={query} filters={COMPANY_AUDIT_LIST_FILTERS} />
        {res.ok ? (
          <>
            <AuditTable
              entries={res.data.data}
              portal="company"
              empty={<EmptyState icon="audit" title={filtered ? "No entries match" : "No activity yet"}>{filtered ? "Try another person, action or date." : "Changes to your products, campaigns and team show here."}</EmptyState>}
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Activity didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
