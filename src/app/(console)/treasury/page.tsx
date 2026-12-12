import type { Metadata } from "next";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFilters } from "@/components/tables/ListFilters";
import { ListFooter } from "@/components/tables/ListToolbar";
import { LedgerTable } from "@/components/treasury/LedgerTable";
import { ReserveActions } from "@/components/treasury/ReserveActions";
import { AdminWalletPanel, CompanyLedgers } from "@/components/treasury/AdminWallet";
import { DataTable, EmptyState, ErrorState, Facts, LocalTime, Notice, Panel, type Column } from "@/components/ui";
import { getLedger, getTreasury } from "@/lib/api/treasury-data";
import { can } from "@/lib/permissions";
import { parseListQuery } from "@/lib/tables/query";
import { LEDGER_LIST_FILTERS, LEDGER_QUERY } from "@/lib/treasury/query";
import { formatCents } from "@/lib/utils/format";
import type { StaffUser } from "@/types/auth";
import type { ListQuery } from "@/types/shared";
import type { Treasury as TreasuryData } from "@/types/treasury";

export const metadata: Metadata = { title: "Treasury" };

const PATH = "/treasury";

/**
 * The platform's money (flow F19, A115, A116): the reserve fund, revenue,
 * what is frozen in products, what companies owe, and the ledger every
 * movement is written to.
 */
export default function TreasuryPage({ searchParams }: PageProps<"/treasury">) {
  return <SignedIn area="admin" permission="treasury.read">{({ user }) => <Treasury user={user} searchParams={searchParams} />}</SignedIn>;
}

const cents = (n: number) => <span className="tabular">{formatCents(n)}</span>;

async function Treasury({ user, searchParams }: { user: StaffUser; searchParams: PageProps<"/treasury">["searchParams"] }) {
  const query = parseListQuery(await searchParams, LEDGER_QUERY);
  const [res, ledger] = await Promise.all([getTreasury(), getLedger(query)]);
  const canManage = can(user, "treasury.manage");

  return (
    <ConsolePage>
      <PageHeader title="Treasury" meta="Investor money stays frozen under its product. Companies are paid from the reserve fund and pay the investors' profit share back into it." />
      <div className="mt-6 flex flex-col gap-6">
        {res.ok ? <Overview data={res.data} canManage={canManage} /> : <ErrorState title="The treasury didn't load" message={res.error.message} />}
        <Ledger query={query} ledger={ledger} canReverse={canManage} />
      </div>
    </ConsolePage>
  );
}

function Overview({ data: t, canManage }: { data: TreasuryData; canManage: boolean }) {
  const b = t.balances;
  const behind: Column<TreasuryData["companiesBehind"][number]>[] = [
    { key: "name", header: "Company", cell: (c) => <span className="font-medium text-ink-900">{c.name}</span> },
    { key: "owed", header: "Still to pay", cell: (c) => formatCents(c.outstandingCents), numeric: true },
    { key: "since", header: "Due since", cell: (c) => (c.oldestDueAt ? <LocalTime iso={c.oldestDueAt} /> : "—") },
  ];
  const frozen: Column<TreasuryData["products"][number]>[] = [
    {
      key: "name",
      header: "Product",
      cell: (p) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{p.name}</span>
          <span className="text-[13px] text-ink-500">{p.companyName}</span>
        </span>
      ),
    },
    { key: "frozen", header: "Frozen", cell: (p) => formatCents(p.frozenCents), numeric: true },
  ];

  return (
    <>
      {t.reserveLow && (
        <p role="alert" className="rounded-2xl border border-danger-700/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">
          The reserve fund is under its alert limit (Settings → Rules). Every admin has been emailed. Payouts and company funding come out of it.
        </p>
      )}
      {t.reserveShort && (
        <p role="alert" className="rounded-2xl border border-danger-700/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">
          If companies pay nothing more, open funding rounds need {formatCents(t.roundExposureCents)} from the reserve fund, more than it holds. Top it up or ask the companies to pay back first.
        </p>
      )}
      {!t.reserveShort && t.roundExposureCents > 0 && (
        <Notice tone="info">Open funding rounds could need up to {formatCents(t.roundExposureCents)} from the reserve fund if their companies pay nothing more.</Notice>
      )}
      {t.checks && !t.checks.balanced && (
        <p role="alert" className="rounded-2xl border border-danger-700/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">
          The last check found the accounts off by {formatCents(Math.abs(t.checks.differenceCents))} (<LocalTime iso={t.checks.checkedAt} />). Every admin has been emailed. Don&apos;t record anything until it&apos;s understood.
        </p>
      )}
      {!t.checks && <Notice tone="caution">The hourly balance check hasn&apos;t run yet, so these totals aren&apos;t confirmed.</Notice>}

      {canManage && <ReserveActions byTx={t.reserveByTx} />}
      {t.adminWallet && <AdminWalletPanel wallet={t.adminWallet} />}
      <CompanyLedgers companies={t.companies} />
      <Panel title="Balances">
        <Facts
          items={[
            { label: "Reserve fund", value: <span className="font-semibold tabular">{formatCents(b.reserveFundCents)}</span> },
            { label: "Platform revenue", value: cents(b.platformRevenueCents) },
            { label: "Frozen in products", value: cents(b.frozenInProductsCents) },
            { label: "Sent to companies, net", value: cents(b.netSentToCompaniesCents) },
            { label: "Investors' Available", value: cents(b.investorAvailableCents) },
            { label: "Investors' pending", value: cents(b.investorPendingCents) },
          ]}
        />
        {t.checks?.balanced && (
          <p className="mt-4 text-xs text-ink-500">
            Every account matched at the last check, <LocalTime iso={t.checks.checkedAt} />.
          </p>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Platform costs">
          <Facts
            items={[
              { label: "Low risk protection", value: cents(t.platformCosts.lowRiskProtectionCents) },
              { label: "Not recovered", value: cents(t.platformCosts.notRecoveredCents) },
              { label: "Underpaid payouts made good", value: cents(t.platformCosts.underpaidSettlementsCents) },
            ]}
          />
        </Panel>
        <Panel title="Companies behind on payment">
          <DataTable
            caption="Companies behind on payment"
            columns={behind}
            rows={t.companiesBehind}
            rowKey={(c) => c.companyId}
            href={(c) => `/companies/${encodeURIComponent(c.companyId)}`}
            empty={<EmptyState icon="building" title="Nobody is behind">Every profit share that is due has been paid.</EmptyState>}
          />
        </Panel>
      </div>

      <Panel title="Frozen by product">
        <DataTable
          caption="Frozen by product"
          columns={frozen}
          rows={t.products}
          rowKey={(p) => p.productId}
          href={(p) => `/investments?productId=${encodeURIComponent(p.productId)}`}
          empty={<EmptyState icon="layers" title="Nothing frozen">Money shows here while investments run.</EmptyState>}
        />
      </Panel>
    </>
  );
}

function Ledger({ query, ledger, canReverse }: { query: ListQuery; ledger: Awaited<ReturnType<typeof getLedger>>; canReverse: boolean }) {
  const filtered = Object.keys(query.filters ?? {}).length > 0;
  return (
    <Panel title="Ledger">
      <div className="flex flex-col gap-4">
        <ListFilters pathname={PATH} query={query} filters={LEDGER_LIST_FILTERS} />
        {ledger.ok ? (
          <>
            <LedgerTable
              entries={ledger.data.data}
              canReverse={canReverse}
              empty={<EmptyState icon="audit" title={filtered ? "No entries match" : "No entries yet"}>{filtered ? "Try another account, type or date." : "Every movement of money is written here."}</EmptyState>}
            />
            <ListFooter pathname={PATH} query={query} count={ledger.data.data.length} total={ledger.data.total} nextCursor={ledger.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="The ledger didn't load" message={ledger.error.message} />
        )}
      </div>
    </Panel>
  );
}
