import type { Metadata } from "next";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { ButtonLink, DataTable, EmptyState, ErrorState, StatusBadge, type Column } from "@/components/ui";
import { getCompanies } from "@/lib/api/company-data";
import { COMPANY_SORTS, COMPANY_STATUSES, companyStatus } from "@/lib/companies/labels";
import { parseListQuery } from "@/lib/tables/query";
import { countryName, formatCents, formatDate, formatNumber } from "@/lib/utils/format";
import type { CompanyAdmin } from "@/types/companies";

export const metadata: Metadata = { title: "Companies" };

const PATH = "/companies";

/** Every company on the platform (plan, section 6, "Companies"). */
export default function CompaniesPage({ searchParams }: PageProps<"/companies">) {
  return <SignedIn area="admin" permission="company.manage">{() => <Companies searchParams={searchParams} />}</SignedIn>;
}

async function Companies({ searchParams }: { searchParams: PageProps<"/companies">["searchParams"] }) {
  const query = parseListQuery(await searchParams, {
    statuses: COMPANY_STATUSES.map((s) => s.value),
    sorts: COMPANY_SORTS.map((s) => s.value),
  });
  const res = await getCompanies(query);

  const columns: Column<CompanyAdmin>[] = [
    { key: "name", header: "Company", cell: (c) => c.name },
    {
      key: "status",
      header: "Status",
      cell: (c) => (
        <span className="flex flex-wrap gap-1.5">
          <StatusBadge tone={companyStatus(c.status).tone}>{companyStatus(c.status).label}</StatusBadge>
          {c.verified && <StatusBadge tone="success">Verified</StatusBadge>}
        </span>
      ),
    },
    { key: "countries", header: "Countries", cell: (c) => (c.countries.length ? c.countries.map(countryName).join(", ") : "—"), hideOnPhone: true },
    { key: "products", header: "Products", cell: (c) => formatNumber(c.productCount), numeric: true },
    { key: "raised", header: "Raised", cell: (c) => formatCents(c.raisedCents), numeric: true },
    { key: "created", header: "Joined", cell: (c) => formatDate(c.createdAt), hideOnPhone: true },
  ];

  return (
    <ConsolePage>
      <PageHeader
        title="Companies"
        meta="Companies on Vestora, their status and what they have raised."
        actions={
          <ButtonLink href="/companies/new" tone="primary">
            Add a company
          </ButtonLink>
        }
      />
      <div className="mt-6">
        <ListToolbar
          pathname={PATH}
          query={query}
          statuses={[{ value: null, label: "All" }, ...COMPANY_STATUSES]}
          sorts={COMPANY_SORTS}
          searchLabel="Search by name or registration number"
        />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <DataTable
              caption="Companies"
              columns={columns}
              rows={res.data.data}
              rowKey={(c) => c.id}
              href={(c) => `${PATH}/${encodeURIComponent(c.id)}`}
              empty={
                <EmptyState
                  icon="building"
                  title={query.q || query.status ? "No companies match" : "No companies yet"}
                  action={query.q || query.status ? undefined : <ButtonLink href="/companies/new">Add a company</ButtonLink>}
                >
                  {query.q || query.status ? "Try another status or search." : "Approve an application, or add a company yourself."}
                </EmptyState>
              }
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Companies didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
