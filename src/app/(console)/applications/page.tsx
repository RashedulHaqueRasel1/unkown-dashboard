import type { Metadata } from "next";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { DataTable, EmptyState, ErrorState, StatusBadge, type Column } from "@/components/ui";
import { getApplications } from "@/lib/api/company-data";
import { APPLICATION_LATE_DAYS, APPLICATION_SORTS, APPLICATION_STATUSES, applicationStatus } from "@/lib/companies/labels";
import { parseListQuery } from "@/lib/tables/query";
import { requestTime } from "@/lib/utils/clock";
import { cn } from "@/lib/utils/cn";
import { bandLabel, countryName, daysSince, formatUtc, humanize, waitingFor } from "@/lib/utils/format";
import type { Application } from "@/types/companies";

export const metadata: Metadata = { title: "Applications" };

const PATH = "/applications";

/** Company applications from the public form (flow F2), oldest first. */
export default function ApplicationsPage({ searchParams }: PageProps<"/applications">) {
  return <SignedIn area="admin" permission="application.review">{() => <Applications searchParams={searchParams} />}</SignedIn>;
}

async function Applications({ searchParams }: { searchParams: PageProps<"/applications">["searchParams"] }) {
  const query = parseListQuery(await searchParams, {
    statuses: APPLICATION_STATUSES.map((s) => s.value),
    sorts: APPLICATION_SORTS.map((s) => s.value),
  });
  const res = await getApplications(query);
  const now = await requestTime();

  const columns: Column<Application>[] = [
    { key: "name", header: "Company", cell: (a) => a.company.name },
    { key: "status", header: "Status", cell: (a) => <StatusBadge tone={applicationStatus(a.status).tone}>{applicationStatus(a.status).label}</StatusBadge> },
    { key: "country", header: "Country", cell: (a) => countryName(a.company.country) },
    { key: "sector", header: "Sector", cell: (a) => humanize(a.company.sector), hideOnPhone: true },
    { key: "raise", header: "Wants to raise", cell: (a) => bandLabel(a.company.raiseBand) },
    {
      key: "waiting",
      header: "Waiting",
      cell: (a) => {
        const open = a.status === "received";
        const late = open && daysSince(a.receivedAt, now) >= APPLICATION_LATE_DAYS;
        return open ? (
          <span className={cn("tabular", late && "font-semibold text-danger-700")} title={formatUtc(a.receivedAt)}>
            {waitingFor(a.receivedAt, now)}
          </span>
        ) : (
          "—"
        );
      },
    },
  ];

  return (
    <ConsolePage>
      <PageHeader title="Applications" meta="Companies that applied on the public site." />
      <div className="mt-6">
        <ListToolbar
          pathname={PATH}
          query={query}
          statuses={[{ value: null, label: "All" }, ...APPLICATION_STATUSES]}
          sorts={APPLICATION_SORTS}
          searchLabel="Search by company, registration number or contact"
        />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <DataTable
              caption="Company applications"
              columns={columns}
              rows={res.data.data}
              rowKey={(a) => a.id}
              href={(a) => `${PATH}/${encodeURIComponent(a.id)}`}
              empty={
                <EmptyState icon="document" title={query.q || query.status ? "No applications match" : "No applications yet"}>
                  {query.q || query.status ? "Try another status or search." : "Companies that apply on the public site appear here."}
                </EmptyState>
              }
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Applications didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
