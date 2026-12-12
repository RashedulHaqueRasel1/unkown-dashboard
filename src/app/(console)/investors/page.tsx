import type { Metadata } from "next";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { Pagination } from "@/components/tables/Pagination";
import { SearchBar } from "@/components/tables/SearchBar";
import { StatusTabs } from "@/components/tables/StatusTabs";
import { DataTable, EmptyState, ErrorState, Icon, StatGrid, StatTile, StatusBadge, type Column } from "@/components/ui";
import { getInvestors } from "@/lib/api/investor-data";
import { initials } from "@/lib/investors/kyc-review";
import { INVESTOR_SORTS, INVESTOR_STATUSES, KYC_STATUSES, investorStatus, kycStatus } from "@/lib/investors/labels";
import { listHref, parseListQuery } from "@/lib/tables/query";
import { countries } from "@/lib/utils/countries";
import { countryName, formatCents, formatDate } from "@/lib/utils/format";
import type { InvestorRow } from "@/types/investors";
import { countQuery as countOnly } from "@/lib/tables/counts";

export const metadata: Metadata = { title: "Investors" };

const PATH = "/investors";

const FILTER_RULES = { kycStatus: KYC_STATUSES.map((s) => s.value), country: (v: string) => /^[A-Z]{2}$/.test(v) };
const FILTERS = [
  { key: "kycStatus", label: "Identity checks", type: "select" as const, options: KYC_STATUSES.map((s) => ({ value: s.value, label: `Identity: ${s.label}` })) },
  { key: "country", label: "Countries", type: "select" as const, options: countries.map((c) => ({ value: c.code, label: c.name })) },
];

/**
 * Every investor (flow F15, A67). The API searches and filters, so results
 * cover the whole list. Phone and email are masked here; opening an investor
 * shows them in full and writes that to the audit log.
 */
export default function InvestorsPage({ searchParams }: PageProps<"/investors">) {
  return <SignedIn area="admin" permission="investor.read">{() => <Investors searchParams={searchParams} />}</SignedIn>;
}

async function Investors({ searchParams }: { searchParams: PageProps<"/investors">["searchParams"] }) {
  const query = parseListQuery(await searchParams, {
    statuses: INVESTOR_STATUSES.map((s) => s.value),
    sorts: INVESTOR_SORTS.map((s) => s.value),
    filters: FILTER_RULES,
  });
  const [res, all, frozen, waiting] = await Promise.all([
    getInvestors(query),
    getInvestors(countOnly({})),
    getInvestors(countOnly({ status: "frozen" })),
    getInvestors(countOnly({ filters: { kycStatus: "pending" } })),
  ]);
  const totalOf = (r: typeof all) => (r.ok ? r.data.total : null);
  const filtered = Boolean(query.q || query.status || query.filters?.kycStatus || query.filters?.country);
  const statuses = [{ value: null, label: "All" }, ...INVESTOR_STATUSES];

  const columns: Column<InvestorRow>[] = [
    {
      key: "name",
      header: "Investor",
      cell: (i) => (
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className="hidden size-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-xs font-bold text-navy-800 sm:flex">
            {initials(i.fullName)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-semibold text-ink-900">{i.fullName}</span>
            <span className="truncate text-[13px] text-ink-500 tabular">
              {[i.username && `@${i.username}`, i.phoneMasked, i.emailMasked].filter(Boolean).join(" · ") || i.id}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Account",
      cell: (i) => <StatusBadge tone={investorStatus(i.status).tone}>{investorStatus(i.status).label}</StatusBadge>,
    },
    { key: "kyc", header: "Identity", cell: (i) => <StatusBadge tone={kycStatus(i.kycStatus).tone}>{kycStatus(i.kycStatus).label}</StatusBadge>, hideOnPhone: true },
    { key: "country", header: "Country", cell: (i) => <span className="text-ink-700">{i.country ? countryName(i.country) : "—"}</span>, hideOnPhone: true },
    { key: "total", header: "Balance", cell: (i) => <span className="font-semibold text-ink-900">{formatCents(i.totalCents)}</span>, numeric: true },
    {
      key: "joined",
      header: "Joined",
      cell: (i) => (
        <span className="flex flex-col">
          <span className="text-ink-700">{formatDate(i.joinedAt)}</span>
          <span className="text-[13px] text-ink-400">{i.lastSeenAt ? `Seen ${formatDate(i.lastSeenAt)}` : "Never seen"}</span>
        </span>
      ),
      hideOnPhone: true,
    },
    {
      key: "open",
      header: "",
      className: "w-px",
      hideOnPhone: true,
      cell: () => <Icon name="chevronRight" className="size-4 text-ink-400" />,
    },
  ];

  return (
    <ConsolePage>
      <PageHeader title="Investors" meta="Find anyone by name, username, phone, email, investor id, deposit address or transaction hash." />

      <StatGrid className="mt-6">
        <StatTile label="All investors" value={totalOf(all)} hint="Every account, open or closed" icon="users" tone="green" href={PATH} current={!filtered && query.status === null} />
        <StatTile label="On hold" value={totalOf(frozen)} hint="Can't invest, deposit or withdraw" icon="lock" tone={totalOf(frozen) ? "caution" : "navy"} href={listHref(PATH, countOnly({ limit: query.limit }), { status: "frozen" })} current={query.status === "frozen"} />
        <StatTile label="Identity waiting" value={totalOf(waiting)} hint="Sent documents, not decided" icon="fingerprint" tone={totalOf(waiting) ? "caution" : "navy"} href="/identity-checks" />
        <StatTile label="Showing now" value={res.ok ? res.data.total : null} hint={filtered ? "Match your search and filters" : "In this list"} icon="search" />
      </StatGrid>

      <div className="mt-8">
        <StatusTabs pathname={PATH} query={query} statuses={statuses} counts={{ "": totalOf(all), frozen: totalOf(frozen) }} label="Filter by account" />
      </div>

      <div className="mt-5 flex flex-col gap-4">
        <SearchBar pathname={PATH} query={query} searchLabel="Name, username, phone, email, id, address or hash" filters={FILTERS} sorts={INVESTOR_SORTS} />
        {res.ok ? (
          <>
            <DataTable
              caption="Investors"
              columns={columns}
              rows={res.data.data}
              rowKey={(i) => i.id}
              href={(i) => `${PATH}/${encodeURIComponent(i.id)}`}
              empty={
                <EmptyState icon={filtered ? "search" : "users"} title={filtered ? "No investors match" : "No investors yet"}>
                  {filtered ? "Try another name or number, or clear the filters." : "Investors show here once they sign up in the app."}
                </EmptyState>
              }
            />
            <Pagination pathname={PATH} query={query} page={res.data} />
          </>
        ) : (
          <ErrorState title="Investors didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
