import type { Metadata } from "next";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { DataTable, EmptyState, ErrorState, StatusBadge, type Column } from "@/components/ui";
import { getInvestors } from "@/lib/api/investor-data";
import { INVESTOR_SORTS, INVESTOR_STATUSES, investorStatus, kycStatus } from "@/lib/investors/labels";
import { parseListQuery } from "@/lib/tables/query";
import { countryName, formatCents, formatDate } from "@/lib/utils/format";
import type { InvestorRow } from "@/types/investors";

export const metadata: Metadata = { title: "Investors" };

const PATH = "/investors";

/**
 * Every investor (flow F15, A67). Phone and email are masked here; opening
 * an investor shows them in full and writes that to the audit log.
 */
export default function InvestorsPage({ searchParams }: PageProps<"/investors">) {
  return <SignedIn area="admin" permission="investor.read">{() => <Investors searchParams={searchParams} />}</SignedIn>;
}

async function Investors({ searchParams }: { searchParams: PageProps<"/investors">["searchParams"] }) {
  const query = parseListQuery(await searchParams, {
    statuses: INVESTOR_STATUSES.map((s) => s.value),
    sorts: INVESTOR_SORTS.map((s) => s.value),
  });
  const res = await getInvestors(query);
  const filtered = Boolean(query.q || query.status);

  const columns: Column<InvestorRow>[] = [
    {
      key: "name",
      header: "Investor",
      cell: (i) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{i.fullName}</span>
          <span className="text-[13px] text-ink-500 tabular">{[i.phoneMasked, i.emailMasked].filter(Boolean).join(" · ") || i.id}</span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Account",
      cell: (i) => (
        <span className="flex flex-wrap gap-1.5">
          <StatusBadge tone={investorStatus(i.status).tone}>{investorStatus(i.status).label}</StatusBadge>
        </span>
      ),
    },
    { key: "kyc", header: "Identity check", cell: (i) => <StatusBadge tone={kycStatus(i.kycStatus).tone}>{kycStatus(i.kycStatus).label}</StatusBadge>, hideOnPhone: true },
    { key: "country", header: "Country", cell: (i) => (i.country ? countryName(i.country) : "—"), hideOnPhone: true },
    { key: "total", header: "Balance", cell: (i) => formatCents(i.totalCents), numeric: true },
    { key: "joined", header: "Joined", cell: (i) => formatDate(i.joinedAt), hideOnPhone: true },
  ];

  return (
    <ConsolePage>
      <PageHeader title="Investors" meta="Find an investor by name, phone, email, username, id, deposit address or transaction hash." />
      <div className="mt-6">
        <ListToolbar
          pathname={PATH}
          query={query}
          statuses={[{ value: null, label: "All" }, ...INVESTOR_STATUSES]}
          sorts={INVESTOR_SORTS}
          searchLabel="Name, phone, email, id, address or hash"
        />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <DataTable
              caption="Investors"
              columns={columns}
              rows={res.data.data}
              rowKey={(i) => i.id}
              href={(i) => `${PATH}/${encodeURIComponent(i.id)}`}
              empty={
                <EmptyState icon="users" title={filtered ? "No investors match" : "No investors yet"}>
                  {filtered ? "Try another status, or search for something else." : "Investors show here once they sign up in the app."}
                </EmptyState>
              }
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Investors didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
