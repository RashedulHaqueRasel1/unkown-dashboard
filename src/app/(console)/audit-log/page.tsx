import type { Metadata } from "next";
import { AuditTable } from "@/components/audit/AuditTable";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFilters } from "@/components/tables/ListFilters";
import { ListFooter } from "@/components/tables/ListToolbar";
import { ButtonLink, EmptyState, ErrorState, Icon } from "@/components/ui";
import { getAuditLog } from "@/lib/api/audit-data";
import { AUDIT_LIST_FILTERS, AUDIT_QUERY, auditExportHref, auditScope } from "@/lib/audit/query";
import { parseListQuery } from "@/lib/tables/query";

export const metadata: Metadata = { title: "Audit log" };

const PATH = "/audit-log";

/**
 * Every change on the platform, and the reads that matter (flow F17, A14):
 * who, for whom, what, which thing, before and after, why, from where.
 * Filter by who, what, thing and dates; download what is shown as CSV.
 */
export default function AuditLogPage({ searchParams }: PageProps<"/audit-log">) {
  return <SignedIn area="admin" permission="audit.read">{() => <AuditLog searchParams={searchParams} />}</SignedIn>;
}

async function AuditLog({ searchParams }: { searchParams: PageProps<"/audit-log">["searchParams"] }) {
  const query = parseListQuery(await searchParams, AUDIT_QUERY);
  const res = await getAuditLog(query);
  const filtered = Object.keys(query.filters ?? {}).length > 0;
  const scope = auditScope(query.filters);

  return (
    <ConsolePage>
      <PageHeader
        title="Audit log"
        meta={scope ?? "Nobody can change or delete an entry, admins included. Downloads are written here too."}
        actions={
          <ButtonLink href={auditExportHref(PATH, query)}>
            <Icon name="arrowDown" className="size-[18px]" />
            Download CSV
          </ButtonLink>
        }
      />
      <div className="mt-6 flex flex-col gap-4">
        <ListFilters pathname={PATH} query={query} filters={AUDIT_LIST_FILTERS} />
        {res.ok ? (
          <>
            <AuditTable
              entries={res.data.data}
              portal="admin"
              empty={<EmptyState icon="audit" title={filtered ? "No entries match" : "No entries yet"}>{filtered ? "Try another person, action or date." : "Every change made on the platform is written here."}</EmptyState>}
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="The audit log didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
