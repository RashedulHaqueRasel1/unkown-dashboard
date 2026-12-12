import type { Metadata } from "next";
import { DepositActions } from "@/components/money/DepositActions";
import { DepositLookup } from "@/components/money/DepositLookup";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { DataTable, EmptyState, ErrorState, LocalTime, RowLead, StatGrid, StatTile, StatusBadge, type Column } from "@/components/ui";
import { getDeposits } from "@/lib/api/money-data";
import { DEPOSIT_TABS, depositStatus, shorten } from "@/lib/money/labels";
import { DEPOSIT_QUERY, MONEY_LIST_FILTERS } from "@/lib/money/query";
import { countTotals } from "@/lib/tables/counts";
import { listHref, parseListQuery } from "@/lib/tables/query";
import { formatCents } from "@/lib/utils/format";
import type { DepositAdmin } from "@/types/money";

export const metadata: Metadata = { title: "Deposits" };

const PATH = "/deposits";

/**
 * Every deposit (flow F12, A83). Deposits happen by themselves; admins watch
 * for stuck ones and fix the few that need a person.
 */
export default function DepositsPage({ searchParams }: PageProps<"/deposits">) {
  return <SignedIn area="admin" permission="deposit.manage">{() => <Deposits searchParams={searchParams} />}</SignedIn>;
}

async function Deposits({ searchParams }: { searchParams: PageProps<"/deposits">["searchParams"] }) {
  const query = parseListQuery(await searchParams, DEPOSIT_QUERY);
  const [res, n] = await Promise.all([
    getDeposits(query),
    countTotals(getDeposits, { all: {}, stuck: { status: "stuck" }, unmatched: { status: "unmatched" }, credited: { status: "credited" }, confirming: { status: "confirming" } }),
  ]);
  const tab = (status: string | null) => listHref(PATH, query, { status });
  const filtered = Boolean(query.q || query.status || Object.keys(query.filters ?? {}).length);

  const columns: Column<DepositAdmin>[] = [
    {
      key: "investor",
      header: "Investor",
      cell: (d) => (d.investor ? <RowLead title={d.investor.name} subtitle={d.reference} /> : <RowLead title="No investor found" subtitle={d.reference} icon="alert" />),
    },
    { key: "amount", header: "Amount", cell: (d) => formatCents(d.amountCents), numeric: true },
    { key: "coin", header: "Coin", cell: (d) => (d.crypto ? `${d.crypto.asset} · ${d.crypto.network}` : "—") },
    { key: "status", header: "Status", cell: (d) => <StatusBadge tone={depositStatus(d.adminStatus).tone}>{depositStatus(d.adminStatus).label}</StatusBadge> },
    { key: "hash", header: "Transaction hash", cell: (d) => (d.crypto?.txHash ? <span className="font-mono text-[13px]">{shorten(d.crypto.txHash)}</span> : "—"), hideOnPhone: true },
    { key: "when", header: "Seen", cell: (d) => <LocalTime iso={d.createdAt} />, hideOnPhone: true },
  ];

  return (
    <ConsolePage>
      <PageHeader
        title="Deposits"
        meta="Deposits are credited by themselves. Under the network's smallest deposit, or on the wrong coin or network, is never credited and never returned."
        actions={<DepositActions />}
      />
      <StatGrid className="mt-6">
        <StatTile label="All deposits" value={n.all} hint="Every one seen" icon="arrowDown" tone="green" href={tab(null)} current={query.status === null} />
        <StatTile label="Stuck over 1 hour" value={n.stuck} hint={n.stuck ? "Check the chain" : "Nothing stuck"} icon="clock" tone={n.stuck ? "danger" : "navy"} href={tab("stuck")} current={query.status === "stuck"} />
        <StatTile label="No investor found" value={n.unmatched} hint={n.unmatched ? "Match by hand" : "All matched"} icon="alert" tone={n.unmatched ? "caution" : "navy"} href={tab("unmatched")} current={query.status === "unmatched"} />
        <StatTile label="Credited" value={n.credited} hint={n.confirming ? `${n.confirming.toLocaleString("en")} confirming` : "In wallets"} icon="check" href={tab("credited")} current={query.status === "credited"} />
      </StatGrid>
      <div className="mt-6">
        <DepositLookup />
      </div>
      <div className="mt-8">
        <ListToolbar
          pathname={PATH}
          query={query}
          statuses={DEPOSIT_TABS}
          sorts={[]}
          searchLabel="Investor, reference code, address or hash"
          filters={MONEY_LIST_FILTERS}
          counts={{ "": n.all, stuck: n.stuck, unmatched: n.unmatched, confirming: n.confirming, credited: n.credited }}
        />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <DataTable
              caption="Deposits"
              columns={columns}
              rows={res.data.data}
              rowKey={(d) => d.id}
              href={(d) => `${PATH}/${encodeURIComponent(d.id)}`}
              empty={
                <EmptyState icon="arrowDown" title={filtered ? "No deposits match" : "No deposits yet"}>
                  {query.status === "stuck" ? "Nothing has been confirming for over an hour." : filtered ? "Try another status, coin or date." : "Deposits show here as the payment provider sees them."}
                </EmptyState>
              }
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Deposits didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
